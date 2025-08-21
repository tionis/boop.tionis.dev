/**
 * MAIN APPLICATION PAGE
 * 
 * This is the entry point for the Boop game application.
 * In Next.js 13+ with the app directory, this file represents the home page route (/).
 * 
 * NEXT.JS APP DIRECTORY STRUCTURE:
 * - src/app/page.tsx = Home page (/)
 * - src/app/layout.tsx = Root layout (wraps all pages)
 * - src/app/globals.css = Global styles
 * 
 * REACT COMPONENT ARCHITECTURE:
 * This demonstrates the "container component" pattern where a page component
 * simply imports and renders the main feature component. This keeps pages
 * simple and makes components reusable.
 * 
 * BENEFITS OF THIS APPROACH:
 * - Clear separation between routing and application logic
 * - Main component could be used in other pages or contexts  
 * - Easy to add page-specific metadata, SEO, or wrapper components
 * - Simple to test the main component independently
 * 
 * FOR REACT BEGINNERS:
 * - This shows how components are imported and used
 * - Demonstrates the single responsibility principle (page only handles routing)
 * - Example of React component composition (building UIs from smaller pieces)
 */

import EnhancedMultiplayerBoop from '../components/EnhancedMultiplayerBoop';

/**
 * HOME PAGE COMPONENT
 * 
 * The default export from page.tsx becomes the page component.
 * Next.js automatically handles routing, so this component renders
 * when users visit the root URL of the application.
 * 
 * COMPONENT PATTERNS DEMONSTRATED:
 * - Simple functional component (no state, just renders children)
 * - Single child component (common pattern for feature pages)
 * - Clean import/export structure
 */
export default function Home() {
  return <EnhancedMultiplayerBoop />;
}
