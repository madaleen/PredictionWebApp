export const controlBase =
  "border border-border/80 bg-background/88 shadow-[0_8px_18px_-14px_rgba(15,23,42,0.18)] transition-all outline-none disabled:opacity-50 dark:bg-card/84 dark:border-border/82 dark:shadow-[0_10px_22px_-16px_rgba(2,6,23,0.44)] dark:hover:bg-card/92";

export const controlInteractive =
  "focus-visible:border-ring/45 focus-visible:ring-2 focus-visible:ring-ring/18 dark:focus-visible:border-ring/55";

export const controlDisabled =
  "disabled:pointer-events-none disabled:cursor-not-allowed";

export const buttonBase =
  "group/button inline-flex shrink-0 items-center justify-center rounded-2xl border border-transparent bg-clip-padding text-sm font-medium whitespace-nowrap transition-all duration-200 outline-none select-none transform-gpu focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/35 disabled:pointer-events-none disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive/20 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

export const menuItemBase =
  "relative flex cursor-pointer items-center gap-2 rounded-2xl text-[13px] outline-hidden select-none transition-colors data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4";

export const menuItemPadding = "px-3 py-2.5";

export const menuItemInteractive =
  "data-inset:pl-7 hover:bg-[var(--menu-hover-bg)] hover:text-[var(--menu-hover-text)] focus:bg-[var(--menu-hover-bg)] focus:text-[var(--menu-hover-text)] dark:hover:bg-[var(--menu-hover-bg)] dark:focus:bg-[var(--menu-hover-bg)]";

export const menuItemDestructive =
  "data-[variant=destructive]:text-destructive data-[variant=destructive]:hover:bg-[var(--menu-destructive-hover-bg)] data-[variant=destructive]:hover:text-destructive data-[variant=destructive]:focus:bg-[var(--menu-destructive-hover-bg)] data-[variant=destructive]:focus:text-destructive";

export const selectItemBase =
  "relative flex w-full cursor-pointer items-center gap-2 rounded-full mx-2 my-1 py-2 pr-8 pl-3 text-xs outline-hidden select-none transition-all font-medium data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 *:[span]:last:flex *:[span]:last:items-center *:[span]:last:gap-2";
