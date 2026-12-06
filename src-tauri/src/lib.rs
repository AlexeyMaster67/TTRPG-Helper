use std::fs;
use tauri::Manager;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            // Automatically perform app data migration from legacy dnd-ait directory
            let _ = perform_app_migration(app.handle());

            if let Ok(config_dir) = app.path().app_config_dir() {
                let _ = fs::create_dir_all(&config_dir);
                let target_db = config_dir.join("ttrpghelper.db");
                let legacy_target_db = config_dir.join("dnd2024.db");

                // Backward-compatibility: if target ttrpghelper.db does not exist (or is 0 bytes),
                // but legacy dnd2024.db exists in config_dir, copy/rename it to ttrpghelper.db
                if (!target_db.exists() || target_db.metadata().map(|m| m.len()).unwrap_or(0) == 0)
                    && legacy_target_db.exists()
                    && legacy_target_db.metadata().map(|m| m.len()).unwrap_or(0) > 0
                {
                    if let Err(e) = fs::copy(&legacy_target_db, &target_db) {
                        eprintln!("Failed to copy legacy database {:?} to {:?}: {}", legacy_target_db, target_db, e);
                    } else {
                        println!("Successfully migrated legacy database from {:?} to {:?}", legacy_target_db, target_db);
                    }
                }

                let need_copy = !target_db.exists()
                    || target_db.metadata().map(|m| m.len()).unwrap_or(0) == 0;

                if need_copy {
                    let mut found_src = None;

                    // 1. Try resource_dir (look for ttrpghelper.db, then legacy dnd2024.db)
                    if let Ok(resource_dir) = app.path().resource_dir() {
                        let candidates = [
                            resource_dir.join("databases").join("ttrpghelper.db"),
                            resource_dir.join("ttrpghelper.db"),
                            resource_dir.join("databases").join("dnd2024.db"),
                            resource_dir.join("dnd2024.db"),
                        ];
                        for c in &candidates {
                            if c.exists() && c.metadata().map(|m| m.len()).unwrap_or(0) > 0 {
                                found_src = Some(c.clone());
                                break;
                            }
                        }
                    }

                    // 2. Try relative to current executable
                    if found_src.is_none() {
                        if let Ok(exe_path) = std::env::current_exe() {
                            if let Some(exe_dir) = exe_path.parent() {
                                let candidates = [
                                    exe_dir.join("databases").join("ttrpghelper.db"),
                                    exe_dir.join("ttrpghelper.db"),
                                    exe_dir.join("resources").join("databases").join("ttrpghelper.db"),
                                    exe_dir.join("databases").join("dnd2024.db"),
                                    exe_dir.join("dnd2024.db"),
                                    exe_dir.join("resources").join("databases").join("dnd2024.db"),
                                ];
                                for c in &candidates {
                                    if c.exists() && c.metadata().map(|m| m.len()).unwrap_or(0) > 0 {
                                        found_src = Some(c.clone());
                                        break;
                                    }
                                }
                            }
                        }
                    }

                    // 3. Try current working directory (dev mode)
                    if found_src.is_none() {
                        let dev_candidates = [
                            std::path::PathBuf::from("src-tauri/databases/ttrpghelper.db"),
                            std::path::PathBuf::from("databases/ttrpghelper.db"),
                            std::path::PathBuf::from("src-tauri/databases/dnd2024.db"),
                            std::path::PathBuf::from("databases/dnd2024.db"),
                        ];
                        for c in &dev_candidates {
                            if c.exists() && c.metadata().map(|m| m.len()).unwrap_or(0) > 0 {
                                found_src = Some(c.clone());
                                break;
                            }
                        }
                    }

                    if let Some(src) = found_src {
                        if let Err(e) = fs::copy(&src, &target_db) {
                            eprintln!("Failed to copy initial database from {:?} to {:?}: {}", src, target_db, e);
                        } else {
                            println!("Successfully seeded database to {:?}", target_db);
                        }
                    } else {
                        eprintln!("Warning: Initial database ttrpghelper.db not found in resources!");
                    }
                }
            }
            Ok(())
        })
        .plugin(tauri_plugin_sql::Builder::default().build())
        .plugin(tauri_plugin_fs::init())
        .invoke_handler(tauri::generate_handler![
            open_player_window,
            create_database_backup,
            list_database_backups,
            run_app_migration,
            open_external_url,
            install_update_and_restart
        ])
        .run(tauri::generate_context!())
        .expect("error while running TTRPG Helper tauri application");
}

#[derive(serde::Serialize, serde::Deserialize, Clone, Debug)]
pub struct BackupEntry {
    pub name: String,
    pub path: String,
    pub size_bytes: u64,
    pub modified_ms: u64,
}

#[derive(serde::Serialize, serde::Deserialize, Clone, Debug)]
pub struct BackupResult {
    pub success: bool,
    pub created: bool,
    pub filename: String,
    pub path: String,
    pub total_backups: usize,
    pub message: String,
}

#[tauri::command]
async fn open_player_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("player-display") {
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }

    let _window = tauri::WebviewWindowBuilder::new(
        &app,
        "player-display",
        tauri::WebviewUrl::App("index.html?view=player".into()),
    )
    .title("TTRPG Helper — Player Display")
    .inner_size(1200.0, 800.0)
    .min_inner_size(800.0, 600.0)
    .build()
    .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
async fn create_database_backup(
    app: tauri::AppHandle,
    date_str: Option<String>,
    force: Option<bool>,
) -> Result<BackupResult, String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let _ = fs::create_dir_all(&config_dir);

    let mut target_db = config_dir.join("ttrpghelper.db");
    if !target_db.exists() || target_db.metadata().map(|m| m.len()).unwrap_or(0) == 0 {
        let legacy_db = config_dir.join("dnd2024.db");
        if legacy_db.exists() && legacy_db.metadata().map(|m| m.len()).unwrap_or(0) > 0 {
            let _ = fs::copy(&legacy_db, &target_db);
        }
    }
    if !target_db.exists() || target_db.metadata().map(|m| m.len()).unwrap_or(0) == 0 {
        let dev_candidates = [
            std::path::PathBuf::from("src-tauri/databases/ttrpghelper.db"),
            std::path::PathBuf::from("databases/ttrpghelper.db"),
            std::path::PathBuf::from("src-tauri/databases/dnd2024.db"),
            std::path::PathBuf::from("databases/dnd2024.db"),
        ];
        for c in &dev_candidates {
            if c.exists() && c.metadata().map(|m| m.len()).unwrap_or(0) > 0 {
                target_db = c.clone();
                break;
            }
        }
    }

    if !target_db.exists() {
        return Err("База данных ttrpghelper.db не найдена для создания копии".into());
    }

    let backup_dir = config_dir.join("backups");
    fs::create_dir_all(&backup_dir).map_err(|e| e.to_string())?;

    let today = date_str.unwrap_or_else(|| {
        let now = std::time::SystemTime::now();
        let duration = now.duration_since(std::time::UNIX_EPOCH).unwrap_or_default();
        let secs = duration.as_secs();
        let days = secs / 86400;
        format!("day-{}", days)
    });

    let filename = format!("ttrpghelper_backup_{}.db", today);
    let dest_path = backup_dir.join(&filename);

    let already_exists = dest_path.exists();
    let force_backup = force.unwrap_or(false);

    let created = if !already_exists || force_backup {
        fs::copy(&target_db, &dest_path).map_err(|e| e.to_string())?;
        true
    } else {
        false
    };

    // Rotation: keep up to 7 latest copies
    let mut backups: Vec<(std::path::PathBuf, std::time::SystemTime)> = Vec::new();
    if let Ok(entries) = fs::read_dir(&backup_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if let Some(name) = p.file_name().and_then(|n| n.to_str()) {
                if (name.starts_with("ttrpghelper_backup_") || name.starts_with("dnd2024_backup_")) && name.ends_with(".db") {
                    let mtime = entry
                        .metadata()
                        .and_then(|m| m.modified())
                        .unwrap_or(std::time::UNIX_EPOCH);
                    backups.push((p, mtime));
                }
            }
        }
    }

    // Sort descending by modification time (most recent first)
    backups.sort_by(|a, b| b.1.cmp(&a.1));

    // Remove older backups exceeding 7
    if backups.len() > 7 {
        for (old_path, _) in &backups[7..] {
            let _ = fs::remove_file(old_path);
        }
    }

    let remaining_count = backups.len().min(7);

    Ok(BackupResult {
        success: true,
        created,
        filename,
        path: dest_path.to_string_lossy().to_string(),
        total_backups: remaining_count,
        message: if created {
            "Резервная копия успешно создана".into()
        } else {
            "Резервная копия за сегодня уже существует".into()
        },
    })
}

#[tauri::command]
async fn list_database_backups(app: tauri::AppHandle) -> Result<Vec<BackupEntry>, String> {
    let config_dir = app.path().app_config_dir().map_err(|e| e.to_string())?;
    let backup_dir = config_dir.join("backups");
    if !backup_dir.exists() {
        return Ok(Vec::new());
    }

    let mut result = Vec::new();
    if let Ok(entries) = fs::read_dir(&backup_dir) {
        for entry in entries.flatten() {
            let p = entry.path();
            if let Some(name) = p.file_name().and_then(|n| n.to_str()) {
                if (name.starts_with("ttrpghelper_backup_") || name.starts_with("dnd2024_backup_")) && name.ends_with(".db") {
                    if let Ok(meta) = entry.metadata() {
                        let modified_ms = meta
                            .modified()
                            .ok()
                            .and_then(|t| t.duration_since(std::time::UNIX_EPOCH).ok())
                            .map(|d| d.as_millis() as u64)
                            .unwrap_or(0);

                        result.push(BackupEntry {
                            name: name.to_string(),
                            path: p.to_string_lossy().to_string(),
                            size_bytes: meta.len(),
                            modified_ms,
                        });
                    }
                }
            }
        }
    }

    result.sort_by(|a, b| b.modified_ms.cmp(&a.modified_ms));
    Ok(result)
}

#[derive(serde::Serialize, serde::Deserialize, Clone, Debug)]
pub struct MigrationReport {
    pub attempted: bool,
    pub migrated: bool,
    pub source_dir: Option<String>,
    pub target_dirs: Vec<String>,
    pub copied_files: Vec<String>,
    pub skipped_reason: Option<String>,
    pub error: Option<String>,
    pub timestamp_ms: u64,
}

pub fn perform_app_migration(app: &tauri::AppHandle) -> MigrationReport {
    let now = std::time::SystemTime::now()
        .duration_since(std::time::UNIX_EPOCH)
        .unwrap_or_default()
        .as_millis() as u64;

    // 1. Determine APPDATA root directory
    let appdata_root = if let Ok(val) = std::env::var("APPDATA") {
        std::path::PathBuf::from(val)
    } else if let Ok(dir) = app.path().config_dir() {
        dir
    } else {
        return MigrationReport {
            attempted: false,
            migrated: false,
            source_dir: None,
            target_dirs: vec![],
            copied_files: vec![],
            skipped_reason: Some("Could not determine AppData or Config directory".into()),
            error: None,
            timestamp_ms: now,
        };
    };

    // Candidate source legacy directories (checked in order of priority)
    let candidate_sources = [
        appdata_root.join("dnd-ait"),
                appdata_root.join("DnD_AIT"),
    ];

    let found_source = candidate_sources.iter().find(|p| p.exists() && p.is_dir());
    let source_dir = match found_source {
        Some(s) => s.clone(),
        None => {
            return MigrationReport {
                attempted: true,
                migrated: false,
                source_dir: None,
                target_dirs: vec![],
                copied_files: vec![],
                skipped_reason: Some("No existing dnd-ait legacy directory found in AppData".into()),
                error: None,
                timestamp_ms: now,
            };
        }
    };

    // Target directories:
    // 1) %APPDATA%/ttrpg-helper (explicit requirement)
    // 2) Tauri app_config_dir (e.g. %APPDATA%/com.alexeymaster67.ttrpghelper)
    let explicit_target = appdata_root.join("ttrpg-helper");
    let mut targets = vec![explicit_target];

    if let Ok(config_dir) = app.path().app_config_dir() {
        if !targets.contains(&config_dir) {
            targets.push(config_dir);
        }
    }

    // Check if target directory already has databases or completed migration
    let primary_target = &targets[0];
    let primary_db = primary_target.join("ttrpghelper.db");
    let legacy_primary_db = primary_target.join("dnd2024.db");
    let migration_marker = primary_target.join("migration_log.json");

    if migration_marker.exists()
        || (primary_db.exists() && primary_db.metadata().map(|m| m.len()).unwrap_or(0) > 0)
        || (legacy_primary_db.exists() && legacy_primary_db.metadata().map(|m| m.len()).unwrap_or(0) > 0)
    {
        return MigrationReport {
            attempted: true,
            migrated: false,
            source_dir: Some(source_dir.to_string_lossy().to_string()),
            target_dirs: targets.iter().map(|p| p.to_string_lossy().to_string()).collect(),
            copied_files: vec![],
            skipped_reason: Some(
                "Target directory already contains database or was previously migrated".into(),
            ),
            error: None,
            timestamp_ms: now,
        };
    }

    // Ensure all target folders and backup subfolders exist
    for target in &targets {
        let _ = fs::create_dir_all(target);
        let _ = fs::create_dir_all(target.join("backups"));
    }

    let mut copied_files = Vec::new();

    // Copy root files (.json, dnd2024.db, SQLite temp files)
    if let Ok(entries) = fs::read_dir(&source_dir) {
        for entry in entries.flatten() {
            let path = entry.path();
            if path.is_file() {
                if let Some(file_name) = path.file_name().and_then(|n| n.to_str()) {
                    let is_target = file_name.ends_with(".json")
                        || file_name == "ttrpghelper.db"
                        || file_name.starts_with("ttrpghelper.db-")
                        || file_name == "dnd2024.db"
                        || file_name.starts_with("dnd2024.db-");

                    if is_target {
                        for target in &targets {
                            let dest = target.join(file_name);
                            if fs::copy(&path, &dest).is_ok() {
                                let label = format!("{} -> {}", file_name, dest.to_string_lossy());
                                if !copied_files.contains(&label) {
                                    copied_files.push(label);
                                }
                            }
                        }
                    }
                }
            } else if path.is_dir() {
                // If backups subdirectory, copy all backups
                if let Some(dir_name) = path.file_name().and_then(|n| n.to_str()) {
                    if dir_name == "backups" {
                        if let Ok(backup_entries) = fs::read_dir(&path) {
                            for b_entry in backup_entries.flatten() {
                                let b_path = b_entry.path();
                                if b_path.is_file() {
                                    if let Some(b_name) = b_path.file_name().and_then(|n| n.to_str()) {
                                        for target in &targets {
                                            let dest = target.join("backups").join(b_name);
                                            if fs::copy(&b_path, &dest).is_ok() {
                                                let label = format!("backups/{} -> {}", b_name, dest.to_string_lossy());
                                                if !copied_files.contains(&label) {
                                                    copied_files.push(label);
                                                }
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }

    let report = MigrationReport {
        attempted: true,
        migrated: !copied_files.is_empty(),
        source_dir: Some(source_dir.to_string_lossy().to_string()),
        target_dirs: targets.iter().map(|p| p.to_string_lossy().to_string()).collect(),
        copied_files: copied_files.clone(),
        skipped_reason: if copied_files.is_empty() {
            Some("No eligible files (.json, ttrpghelper.db, dnd2024.db, backups) found in source".into())
        } else {
            None
        },
        error: None,
        timestamp_ms: now,
    };

    if let Ok(log_json) = serde_json::to_string_pretty(&report) {
        for target in &targets {
            let log_path = target.join("migration_log.json");
            let _ = fs::write(&log_path, &log_json);
        }
    }

    println!(
        "[Migration] TTRPG Helper AppData migration: {} files copied",
        copied_files.len()
    );
    report
}

#[tauri::command]
async fn run_app_migration(app: tauri::AppHandle) -> Result<MigrationReport, String> {
    Ok(perform_app_migration(&app))
}


pub fn validate_external_url(raw: &str) -> Result<String, String> {
    let trimmed = raw.trim();
    if trimmed.is_empty() || trimmed.len() > 2048 {
        return Err("Invalid URL length".into());
    }
    let lower = trimmed.to_ascii_lowercase();
    if !(lower.starts_with("https://") || lower.starts_with("http://")) {
        return Err("Only http:// and https:// URLs are permitted".into());
    }
    if trimmed.chars().any(|c| {
        c.is_control()
            || c.is_whitespace()
            || matches!(c, '"' | '\'' | '`' | '<' | '>' | '|' | ';')
    }) {
        return Err("URL contains disallowed characters".into());
    }
    Ok(trimmed.to_string())
}

pub fn sanitize_installer_filename(filename: Option<String>) -> Result<String, String> {
    let raw = filename.unwrap_or_else(|| "TTRPG_Helper_Setup.exe".to_string());
    let base = std::path::Path::new(&raw)
        .file_name()
        .and_then(|s| s.to_str())
        .ok_or_else(|| "Invalid installer filename".to_string())?
        .trim();

    if base.is_empty()
        || base.len() > 128
        || base.contains("..")
        || !base
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-'))
    {
        return Err("Installer filename contains disallowed characters".into());
    }

    let lower = base.to_ascii_lowercase();
    if !(lower.ends_with(".exe") || lower.ends_with(".msi")) {
        return Err("Installer must be an .exe or .msi package".into());
    }

    Ok(base.to_string())
}

pub fn sha256_hex(data: &[u8]) -> String {
    const K: [u32; 64] = [
        0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
        0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
        0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
        0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
        0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
        0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
        0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
        0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ];
    let mut h: [u32; 8] = [
        0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
        0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ];
    let bit_len = (data.len() as u64).wrapping_mul(8);
    let mut msg = Vec::with_capacity(data.len() + 72);
    msg.extend_from_slice(data);
    msg.push(0x80);
    while (msg.len() % 64) != 56 {
        msg.push(0);
    }
    msg.extend_from_slice(&bit_len.to_be_bytes());

    for chunk in msg.chunks_exact(64) {
        let mut w = [0u32; 64];
        for i in 0..16 {
            let idx = i * 4;
            w[i] = u32::from_be_bytes([chunk[idx], chunk[idx + 1], chunk[idx + 2], chunk[idx + 3]]);
        }
        for i in 16..64 {
            let s0 = w[i - 15].rotate_right(7) ^ w[i - 15].rotate_right(18) ^ (w[i - 15] >> 3);
            let s1 = w[i - 2].rotate_right(17) ^ w[i - 2].rotate_right(19) ^ (w[i - 2] >> 10);
            w[i] = w[i - 16].wrapping_add(s0).wrapping_add(w[i - 7]).wrapping_add(s1);
        }
        let [mut a, mut b, mut c, mut d, mut e, mut f, mut g, mut hh] = h;
        for i in 0..64 {
            let s1 = e.rotate_right(6) ^ e.rotate_right(11) ^ e.rotate_right(25);
            let ch = (e & f) ^ ((!e) & g);
            let temp1 = hh.wrapping_add(s1).wrapping_add(ch).wrapping_add(K[i]).wrapping_add(w[i]);
            let s0 = a.rotate_right(2) ^ a.rotate_right(13) ^ a.rotate_right(22);
            let maj = (a & b) ^ (a & c) ^ (b & c);
            let temp2 = s0.wrapping_add(maj);

            hh = g;
            g = f;
            f = e;
            e = d.wrapping_add(temp1);
            d = c;
            c = b;
            b = a;
            a = temp1.wrapping_add(temp2);
        }
        h[0] = h[0].wrapping_add(a);
        h[1] = h[1].wrapping_add(b);
        h[2] = h[2].wrapping_add(c);
        h[3] = h[3].wrapping_add(d);
        h[4] = h[4].wrapping_add(e);
        h[5] = h[5].wrapping_add(f);
        h[6] = h[6].wrapping_add(g);
        h[7] = h[7].wrapping_add(hh);
    }

    let mut out = String::with_capacity(64);
    for word in h {
        out.push_str(&format!("{:08x}", word));
    }
    out
}

#[tauri::command]
async fn open_external_url(url: String) -> Result<(), String> {
    let safe_url = validate_external_url(&url)?;
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        std::process::Command::new("rundll32.exe")
            .args(["url.dll,FileProtocolHandler", &safe_url])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| e.to_string())?;
        Ok(())
    }
    #[cfg(not(target_os = "windows"))]
    {
        #[cfg(target_os = "macos")]
        {
            std::process::Command::new("open")
                .arg(&safe_url)
                .spawn()
                .map_err(|e| e.to_string())?;
        }
        #[cfg(target_os = "linux")]
        {
            std::process::Command::new("xdg-open")
                .arg(&safe_url)
                .spawn()
                .map_err(|e| e.to_string())?;
        }
        Ok(())
    }
}

#[tauri::command]
async fn install_update_and_restart(
    _app: tauri::AppHandle,
    bytes: Vec<u8>,
    filename: Option<String>,
    expected_sha256: Option<String>,
) -> Result<(), String> {
    if bytes.is_empty() {
        return Err("Installer payload is empty".into());
    }

    let safe_name = sanitize_installer_filename(filename)?;
    if safe_name.to_ascii_lowercase().ends_with(".exe")
        && (bytes.len() < 2 || &bytes[..2] != b"MZ")
    {
        return Err("Invalid Windows executable signature".into());
    }

    if let Some(expected) = expected_sha256 {
        let actual = sha256_hex(&bytes);
        if actual != expected.trim().to_ascii_lowercase() {
            return Err("Installer SHA-256 checksum verification failed".into());
        }
    }

    let temp_file = std::env::temp_dir().join(&safe_name);
    fs::write(&temp_file, &bytes).map_err(|e| format!("Failed to write installer: {}", e))?;

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        std::process::Command::new(&temp_file)
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| format!("Failed to spawn installer: {}", e))?;
    }
    #[cfg(not(target_os = "windows"))]
    {
        std::process::Command::new(&temp_file)
            .spawn()
            .map_err(|e| format!("Failed to spawn installer: {}", e))?;
    }

    std::process::exit(0);
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validates_external_urls_strictly() {
        assert_eq!(
            validate_external_url(" https://discord.gg/MGnjS3ceEh ").unwrap(),
            "https://discord.gg/MGnjS3ceEh"
        );
        assert!(validate_external_url("http://localhost:5173").is_ok());
        assert!(validate_external_url("javascript:alert(1)").is_err());
        assert!(validate_external_url("file:///C:/Windows/win.ini").is_err());
        assert!(validate_external_url("https://example.com & calc").is_err());
    }

    #[test]
    fn sanitizes_installer_filenames() {
        assert_eq!(
            sanitize_installer_filename(Some("TTRPG_Helper_Setup.exe".into())).unwrap(),
            "TTRPG_Helper_Setup.exe"
        );
        assert_eq!(
            sanitize_installer_filename(Some("../../evil.exe".into())).unwrap(),
            "evil.exe"
        );
        assert!(sanitize_installer_filename(Some("payload.bat".into())).is_err());
        assert!(sanitize_installer_filename(Some("bad name.exe".into())).is_err());
    }

    #[test]
    fn computes_nist_sha256_vectors() {
        assert_eq!(
            sha256_hex(b""),
            "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855"
        );
        assert_eq!(
            sha256_hex(b"abc"),
            "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
        );
    }
}
