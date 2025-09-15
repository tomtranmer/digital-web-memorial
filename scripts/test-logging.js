#!/usr/bin/env node

/**
 * Logging Configuration Test Script
 * Run this to test different log levels and configurations
 */

import { logger } from '../lib/logger.js';

console.log('=== Logging Configuration Test ===\n');

// Test current configuration
console.log('Current Configuration:');
console.log(JSON.stringify(logger.getConfig(), null, 2));
console.log();

// Test different log levels
console.log('Testing Log Levels:');
logger.error('This is an ERROR message');
logger.warn('This is a WARN message');
logger.info('This is an INFO message');
logger.debug('This is a DEBUG message');
console.log();

// Test specialized loggers
console.log('Testing Specialized Loggers:');
import { logApi, logImage, logDatabase } from '../lib/logger.js';

logApi.request('test-endpoint', { param: 'value' });
logApi.success('test-endpoint', { result: 'success' });
logApi.error('test-endpoint', new Error('Test error'));

logImage.processing('resize', { from: '1920x1080', to: '1280x720' });
logImage.success('compression', { ratio: '65%' });
logImage.error('processing', new Error('Image processing failed'));

logDatabase.operation('SELECT', 'memories');
logDatabase.error('SELECT', new Error('Connection timeout'), 1);
logDatabase.retry('SELECT', 1000);

console.log('\n=== Test Complete ===');

// Show how to enable debug mode
console.log('\nTo enable debug logging temporarily:');
console.log('logger.enableDebug();');

console.log('\nTo reset to environment defaults:');
console.log('logger.resetToDefaults();');