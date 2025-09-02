/**
 * =============================================================================
 * JEST TEST SETUP CONFIGURATION
 * =============================================================================
 * 
 * Test environment setup for Jest testing framework.
 * Configures custom DOM matchers for improved testing assertions.
 * 
 * Provides enhanced matchers such as:
 * - toHaveTextContent() - Check element text content
 * - toBeVisible() - Check element visibility
 * - toBeInTheDocument() - Check DOM presence
 * - toHaveClass() - Check CSS classes
 * 
 * @author Generated with Claude Code
 * @version 2.0.0
 */

// Import jest-dom custom matchers for DOM node assertions
import '@testing-library/jest-dom';
