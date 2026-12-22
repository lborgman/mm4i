// globals.d.ts
interface Window {
    logConsoleHereIs: (msg: string) => void;
    mkElt: (...args: any[]) => HTMLElement;
    fastLog4bug: (msg: string, msDelay?: number) => void;
    // Add any other window globals here
}