"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSession = getSession;
exports.launchBrowser = launchBrowser;
exports.closeBrowser = closeBrowser;
exports.navigateTo = navigateTo;
exports.waitForSelector = waitForSelector;
exports.fillField = fillField;
exports.clickElement = clickElement;
exports.getTextContent = getTextContent;
exports.extractTableData = extractTableData;
exports.waitForNavigation = waitForNavigation;
exports.isLoggedIn = isLoggedIn;
exports.login = login;
exports.searchFlights = searchFlights;
exports.extractFlightResults = extractFlightResults;
exports.getBookingDetails = getBookingDetails;
exports.getSeatMap = getSeatMap;
exports.getTrueBlueBalance = getTrueBlueBalance;
exports.getUpcomingTrips = getUpcomingTrips;
exports.getFlightStatus = getFlightStatus;
const playwright_1 = require("playwright");
let session = null;
async function getSession() {
    if (session) {
        try {
            // Check if page is still alive
            await session.page.title();
            return session;
        }
        catch {
            session = null;
        }
    }
    return launchBrowser();
}
async function launchBrowser(headless = true) {
    const browser = await playwright_1.chromium.launch({
        headless,
        args: ["--no-sandbox", "--disable-setuid-sandbox"],
    });
    const context = await browser.newContext({
        userAgent: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
        viewport: { width: 1280, height: 800 },
        locale: "en-US",
    });
    const page = await context.newPage();
    session = { browser, context, page };
    return session;
}
async function closeBrowser() {
    if (session) {
        await session.browser.close();
        session = null;
    }
}
async function navigateTo(url) {
    const { page } = await getSession();
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    return page;
}
async function waitForSelector(page, selector, timeout = 15000) {
    await page.waitForSelector(selector, { timeout });
}
async function fillField(page, selector, value) {
    await page.waitForSelector(selector, { timeout: 10000 });
    await page.fill(selector, value);
}
async function clickElement(page, selector) {
    await page.waitForSelector(selector, { timeout: 10000 });
    await page.click(selector);
}
async function getTextContent(page, selector) {
    try {
        await page.waitForSelector(selector, { timeout: 5000 });
        return page.textContent(selector);
    }
    catch {
        return null;
    }
}
async function extractTableData(page, tableSelector) {
    return page.evaluate((sel) => {
        const table = document.querySelector(sel);
        if (!table)
            return [];
        const headers = [];
        const rows = [];
        const headerCells = table.querySelectorAll("thead th, thead td");
        headerCells.forEach((cell) => {
            headers.push(cell.textContent?.trim() ?? "");
        });
        const bodyRows = table.querySelectorAll("tbody tr");
        bodyRows.forEach((row) => {
            const rowData = {};
            const cells = row.querySelectorAll("td");
            cells.forEach((cell, i) => {
                rowData[headers[i] ?? `col${i}`] = cell.textContent?.trim() ?? "";
            });
            rows.push(rowData);
        });
        return rows;
    }, tableSelector);
}
async function waitForNavigation(page) {
    await page.waitForLoadState("domcontentloaded", { timeout: 30000 });
}
async function isLoggedIn(page) {
    try {
        await page.goto("https://www.jetblue.com/trueblue/account-summary", {
            waitUntil: "domcontentloaded",
            timeout: 15000,
        });
        const url = page.url();
        return !url.includes("login") && !url.includes("signin");
    }
    catch {
        return false;
    }
}
async function login(page, email, password) {
    try {
        await page.goto("https://www.jetblue.com/trueblue/login", {
            waitUntil: "domcontentloaded",
            timeout: 30000,
        });
        // Accept cookies if prompted
        try {
            const cookieBtn = await page.$('[data-testid="cookie-accept"], #onetrust-accept-btn-handler, button:has-text("Accept")');
            if (cookieBtn)
                await cookieBtn.click();
        }
        catch {
            // ignore
        }
        await page.waitForSelector('input[name="loginName"], input[type="email"], #username', { timeout: 10000 });
        await page.fill('input[name="loginName"], input[type="email"], #username', email);
        await page.fill('input[name="password"], input[type="password"], #password', password);
        await Promise.all([
            page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 30000 }),
            page.click('button[type="submit"], input[type="submit"], button:has-text("Log in"), button:has-text("Sign in")'),
        ]);
        const currentUrl = page.url();
        if (currentUrl.includes("login") || currentUrl.includes("signin")) {
            const errorText = await page.textContent('.error-message, [role="alert"], .alert-danger');
            return {
                success: false,
                message: errorText ?? "Login failed. Please check your credentials.",
            };
        }
        return { success: true, message: "Successfully logged in to JetBlue." };
    }
    catch (err) {
        return {
            success: false,
            message: `Login error: ${err instanceof Error ? err.message : String(err)}`,
        };
    }
}
async function searchFlights(page, origin, destination, date, passengers, cabinClass) {
    await page.goto("https://www.jetblue.com/", {
        waitUntil: "domcontentloaded",
        timeout: 30000,
    });
    // Accept cookies if prompted
    try {
        const cookieBtn = await page.$('[data-testid="cookie-accept"], #onetrust-accept-btn-handler');
        if (cookieBtn)
            await cookieBtn.click();
    }
    catch {
        // ignore
    }
    // Fill origin
    await page.click('[data-testid="origin-airport"], input[placeholder*="From"]');
    await page.fill('[data-testid="origin-airport"], input[placeholder*="From"]', origin);
    await page.waitForTimeout(1000);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    // Fill destination
    await page.click('[data-testid="destination-airport"], input[placeholder*="To"]');
    await page.fill('[data-testid="destination-airport"], input[placeholder*="To"]', destination);
    await page.waitForTimeout(1000);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    // Set date
    await page.click('[data-testid="depart-date"], input[placeholder*="Depart"]');
    await page.fill('[data-testid="depart-date"], input[placeholder*="Depart"]', date);
    // Set passengers
    if (passengers > 1) {
        const passengerSelector = '[data-testid="passenger-count"], button:has-text("Passengers")';
        await page.click(passengerSelector);
        for (let i = 1; i < passengers; i++) {
            await page.click('[data-testid="adult-plus"], button[aria-label*="Add adult"]');
        }
    }
    // Set cabin class if not economy
    if (cabinClass.toLowerCase() !== "economy") {
        await page.selectOption('select[name="cabinClass"], [data-testid="cabin-class"]', { label: cabinClass });
    }
    // Submit search
    await Promise.all([
        page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 30000 }),
        page.click('button[type="submit"]:has-text("Search"), button:has-text("Find flights")'),
    ]);
    // Extract flight results
    return extractFlightResults(page);
}
async function extractFlightResults(page) {
    await page.waitForTimeout(2000);
    return page.evaluate(() => {
        const flights = [];
        const flightCards = document.querySelectorAll('[data-testid="flight-result"], .flight-card, [class*="FlightCard"], [class*="flightCard"]');
        flightCards.forEach((card, index) => {
            const getText = (sel) => card.querySelector(sel)?.textContent?.trim() ?? "";
            flights.push({
                id: `flight-${index}`,
                flightNumber: getText('[data-testid="flight-number"]') ||
                    getText('[class*="flightNumber"]') ||
                    getText(".flight-number"),
                origin: getText('[data-testid="origin"]') ||
                    getText('[class*="origin"]') ||
                    getText(".origin"),
                destination: getText('[data-testid="destination"]') ||
                    getText('[class*="destination"]') ||
                    getText(".destination"),
                departureTime: getText('[data-testid="depart-time"]') ||
                    getText('[class*="departTime"]') ||
                    getText(".depart-time"),
                arrivalTime: getText('[data-testid="arrive-time"]') ||
                    getText('[class*="arriveTime"]') ||
                    getText(".arrive-time"),
                duration: getText('[data-testid="duration"]') ||
                    getText('[class*="duration"]') ||
                    getText(".duration"),
                price: getText('[data-testid="price"]') ||
                    getText('[class*="price"]') ||
                    getText(".price"),
                stops: getText('[data-testid="stops"]') ||
                    getText('[class*="stops"]') ||
                    getText(".stops"),
                rawHtml: card.innerHTML.substring(0, 500),
            });
        });
        return flights;
    });
}
async function getBookingDetails(page, confirmationCode) {
    await page.goto(`https://www.jetblue.com/manage-trips/trip-details?confirmation=${confirmationCode}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2000);
    return page.evaluate(() => {
        const getText = (sel) => document.querySelector(sel)?.textContent?.trim() ?? "";
        return {
            confirmationCode: getText('[data-testid="confirmation-code"]') ||
                getText('[class*="confirmationCode"]'),
            passengerName: getText('[data-testid="passenger-name"]') ||
                getText('[class*="passengerName"]'),
            flightNumber: getText('[data-testid="flight-number"]') ||
                getText('[class*="flightNumber"]'),
            origin: getText('[data-testid="origin"]') || getText('[class*="origin"]'),
            destination: getText('[data-testid="destination"]') ||
                getText('[class*="destination"]'),
            departureDate: getText('[data-testid="departure-date"]') ||
                getText('[class*="departureDate"]'),
            departureTime: getText('[data-testid="departure-time"]') ||
                getText('[class*="departureTime"]'),
            arrivalTime: getText('[data-testid="arrival-time"]') ||
                getText('[class*="arrivalTime"]'),
            cabinClass: getText('[data-testid="cabin-class"]') ||
                getText('[class*="cabinClass"]'),
            seatAssignment: getText('[data-testid="seat"]') || getText('[class*="seat"]'),
            status: getText('[data-testid="booking-status"]') ||
                getText('[class*="bookingStatus"]'),
            pageTitle: document.title,
            pageUrl: window.location.href,
        };
    });
}
async function getSeatMap(page, flightId) {
    await page.waitForTimeout(1000);
    return page.evaluate(() => {
        const seats = [];
        const seatEls = document.querySelectorAll('[data-testid*="seat"], [class*="seat-"], [class*="Seat"]');
        seatEls.forEach((el) => {
            const seatNum = el.getAttribute("data-seat") ||
                el.getAttribute("data-testid") ||
                el.textContent?.trim() ||
                "";
            if (seatNum) {
                seats.push({
                    seatNumber: seatNum,
                    available: !el.classList.contains("occupied") &&
                        !el.classList.contains("unavailable") &&
                        !el.hasAttribute("disabled"),
                    type: el.classList.contains("extra-legroom")
                        ? "extra-legroom"
                        : el.classList.contains("mint")
                            ? "mint"
                            : "standard",
                    row: seatNum.replace(/[A-Za-z]/g, ""),
                    column: seatNum.replace(/[0-9]/g, ""),
                });
            }
        });
        return seats;
    });
}
async function getTrueBlueBalance(page) {
    await page.goto("https://www.jetblue.com/trueblue/account-summary", {
        waitUntil: "domcontentloaded",
        timeout: 30000,
    });
    await page.waitForTimeout(2000);
    return page.evaluate(() => {
        const getText = (sel) => document.querySelector(sel)?.textContent?.trim() ?? "";
        return {
            points: getText('[data-testid="points-balance"]') ||
                getText('[class*="pointsBalance"]') ||
                getText('[class*="points-balance"]'),
            memberName: getText('[data-testid="member-name"]') ||
                getText('[class*="memberName"]'),
            memberSince: getText('[data-testid="member-since"]') ||
                getText('[class*="memberSince"]'),
            tier: getText('[data-testid="mosaic-status"]') ||
                getText('[class*="mosaicStatus"]') ||
                getText('[class*="tier"]'),
            pageUrl: window.location.href,
        };
    });
}
async function getUpcomingTrips(page) {
    await page.goto("https://www.jetblue.com/manage-trips", {
        waitUntil: "domcontentloaded",
        timeout: 30000,
    });
    await page.waitForTimeout(2000);
    return page.evaluate(() => {
        const trips = [];
        const tripCards = document.querySelectorAll('[data-testid="trip-card"], [class*="tripCard"], [class*="trip-card"]');
        tripCards.forEach((card) => {
            const getText = (sel) => card.querySelector(sel)?.textContent?.trim() ?? "";
            trips.push({
                confirmationCode: getText('[data-testid="confirmation"]') ||
                    getText('[class*="confirmation"]'),
                destination: getText('[data-testid="destination"]') ||
                    getText('[class*="destination"]'),
                departureDate: getText('[data-testid="departure-date"]') ||
                    getText('[class*="departureDate"]'),
                flightNumber: getText('[data-testid="flight-number"]') ||
                    getText('[class*="flightNumber"]'),
                status: getText('[data-testid="status"]') || getText('[class*="status"]'),
            });
        });
        return trips;
    });
}
async function getFlightStatus(page, flightNumber, date) {
    const encodedFlight = encodeURIComponent(flightNumber);
    const encodedDate = encodeURIComponent(date);
    await page.goto(`https://www.jetblue.com/flight-status?flight=${encodedFlight}&date=${encodedDate}`, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2000);
    return page.evaluate((fn) => {
        const getText = (sel) => document.querySelector(sel)?.textContent?.trim() ?? "";
        return {
            flightNumber: fn,
            status: getText('[data-testid="flight-status"]') ||
                getText('[class*="flightStatus"]') ||
                getText("[class*='status']"),
            gate: getText('[data-testid="gate"]') ||
                getText('[class*="gate"]'),
            terminal: getText('[data-testid="terminal"]') ||
                getText('[class*="terminal"]'),
            scheduledDeparture: getText('[data-testid="scheduled-departure"]') ||
                getText('[class*="scheduledDeparture"]'),
            estimatedDeparture: getText('[data-testid="estimated-departure"]') ||
                getText('[class*="estimatedDeparture"]'),
            scheduledArrival: getText('[data-testid="scheduled-arrival"]') ||
                getText('[class*="scheduledArrival"]'),
            estimatedArrival: getText('[data-testid="estimated-arrival"]') ||
                getText('[class*="estimatedArrival"]'),
            origin: getText('[data-testid="origin"]') || getText('[class*="origin"]'),
            destination: getText('[data-testid="destination"]') ||
                getText('[class*="destination"]'),
            pageUrl: window.location.href,
            pageTitle: document.title,
        };
    }, flightNumber);
}
//# sourceMappingURL=browser.js.map