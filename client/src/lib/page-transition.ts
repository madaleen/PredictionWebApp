/**
 * Utility to handle page exit animations before navigating to a new route.
 * Adds a class to the document element, waits for the animation duration,
 * then executes the navigation callback.
 */
export async function runPageLeaveTransition(
  navigateFn: () => void | Promise<void>,
  options: { className?: string; duration?: number } = {},
) {
  const { className = "page-leaving", duration = 180 } = options;

  // Add the class to trigger the CSS animation
  document.documentElement.classList.add(className);

  // Wait for the animation to complete
  await new Promise((resolve) => setTimeout(resolve, duration));

  // Perform the actual navigation
  await navigateFn();

  // Remove the class after navigation so the next page doesn't start in a "leaving" state
  // We use a small timeout to ensure the new DOM is ready
  requestAnimationFrame(() => {
    document.documentElement.classList.remove(className);
    document.documentElement.classList.remove("page-leaving-backward");
    document.documentElement.classList.remove("page-leaving-dissolve");
  });
}
