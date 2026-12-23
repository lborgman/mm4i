// globals.d.ts
interface Window {
    logConsoleHereIs: (msg: string) => void;
    OLDmkElt: (...args: any[]) => HTMLElement;
    fastLog4bug: (msg: string, msDelay?: number) => void;
    alertError: (msg: string, e: any) => void;
    // Add any other window globals here
}