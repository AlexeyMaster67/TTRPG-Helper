/**
 * TTRPG Helper - D&D 5e Family Rule Engines Module
 * Exports adapters and registers them with multi-system registry.
 */

import { registerRuleEngine } from '../registry';
import { srd521Engine } from './srd_5_2_1';

// Register built-in SRD 5.2.1 engine with central registry
registerRuleEngine(srd521Engine);

export * from './dndBase';
export * from './srd_5_2_1';
