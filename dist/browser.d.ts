import { Browser, BrowserContext, Page } from "playwright";
export interface BrowserSession {
    browser: Browser;
    context: BrowserContext;
    page: Page;
}
export declare function getSession(): Promise<BrowserSession>;
export declare function launchBrowser(headless?: boolean): Promise<BrowserSession>;
export declare function closeBrowser(): Promise<void>;
export declare function navigateTo(url: string): Promise<Page>;
export declare function waitForSelector(page: Page, selector: string, timeout?: number): Promise<void>;
export declare function fillField(page: Page, selector: string, value: string): Promise<void>;
export declare function clickElement(page: Page, selector: string): Promise<void>;
export declare function getTextContent(page: Page, selector: string): Promise<string | null>;
export declare function extractTableData(page: Page, tableSelector: string): Promise<Record<string, string>[]>;
export declare function waitForNavigation(page: Page): Promise<void>;
export declare function isLoggedIn(page: Page): Promise<boolean>;
export declare function login(page: Page, email: string, password: string): Promise<{
    success: boolean;
    message: string;
}>;
export declare function searchFlights(page: Page, origin: string, destination: string, date: string, passengers: number, cabinClass: string): Promise<object[]>;
export declare function extractFlightResults(page: Page): Promise<object[]>;
export declare function getBookingDetails(page: Page, confirmationCode: string): Promise<object>;
export declare function getSeatMap(page: Page, flightId: string): Promise<object[]>;
export declare function getTrueBlueBalance(page: Page): Promise<object>;
export declare function getUpcomingTrips(page: Page): Promise<object[]>;
export declare function getFlightStatus(page: Page, flightNumber: string, date: string): Promise<object>;
//# sourceMappingURL=browser.d.ts.map