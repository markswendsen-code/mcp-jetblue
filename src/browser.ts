import { Browser, BrowserContext, Page, chromium } from "playwright";

export interface BrowserSession {
  browser: Browser;
  context: BrowserContext;
  page: Page;
}

let session: BrowserSession | null = null;

export async function getSession(): Promise<BrowserSession> {
  if (session) {
    try {
      // Check if page is still alive
      await session.page.title();
      return session;
    } catch {
      session = null;
    }
  }
  return launchBrowser();
}

export async function launchBrowser(headless = true): Promise<BrowserSession> {
  const browser = await chromium.launch({
    headless,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  });

  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    viewport: { width: 1280, height: 800 },
    locale: "en-US",
  });

  const page = await context.newPage();
  session = { browser, context, page };
  return session;
}

export async function closeBrowser(): Promise<void> {
  if (session) {
    await session.browser.close();
    session = null;
  }
}

export async function navigateTo(url: string): Promise<Page> {
  const { page } = await getSession();
  await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
  return page;
}

export async function waitForSelector(
  page: Page,
  selector: string,
  timeout = 15000
): Promise<void> {
  await page.waitForSelector(selector, { timeout });
}

export async function fillField(
  page: Page,
  selector: string,
  value: string
): Promise<void> {
  await page.waitForSelector(selector, { timeout: 10000 });
  await page.fill(selector, value);
}

export async function clickElement(
  page: Page,
  selector: string
): Promise<void> {
  await page.waitForSelector(selector, { timeout: 10000 });
  await page.click(selector);
}

export async function getTextContent(
  page: Page,
  selector: string
): Promise<string | null> {
  try {
    await page.waitForSelector(selector, { timeout: 5000 });
    return page.textContent(selector);
  } catch {
    return null;
  }
}

export async function extractTableData(
  page: Page,
  tableSelector: string
): Promise<Record<string, string>[]> {
  return page.evaluate((sel) => {
    const table = document.querySelector(sel);
    if (!table) return [];

    const headers: string[] = [];
    const rows: Record<string, string>[] = [];

    const headerCells = table.querySelectorAll("thead th, thead td");
    headerCells.forEach((cell) => {
      headers.push(cell.textContent?.trim() ?? "");
    });

    const bodyRows = table.querySelectorAll("tbody tr");
    bodyRows.forEach((row) => {
      const rowData: Record<string, string> = {};
      const cells = row.querySelectorAll("td");
      cells.forEach((cell, i) => {
        rowData[headers[i] ?? `col${i}`] = cell.textContent?.trim() ?? "";
      });
      rows.push(rowData);
    });

    return rows;
  }, tableSelector);
}

export async function waitForNavigation(page: Page): Promise<void> {
  await page.waitForLoadState("domcontentloaded", { timeout: 30000 });
}

export async function isLoggedIn(page: Page): Promise<boolean> {
  try {
    await page.goto("https://www.jetblue.com/trueblue/account-summary", {
      waitUntil: "domcontentloaded",
      timeout: 15000,
    });
    const url = page.url();
    return !url.includes("login") && !url.includes("signin");
  } catch {
    return false;
  }
}

export async function login(
  page: Page,
  email: string,
  password: string
): Promise<{ success: boolean; message: string }> {
  try {
    await page.goto("https://www.jetblue.com/trueblue/login", {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });

    // Accept cookies if prompted
    try {
      const cookieBtn = await page.$(
        '[data-testid="cookie-accept"], #onetrust-accept-btn-handler, button:has-text("Accept")'
      );
      if (cookieBtn) await cookieBtn.click();
    } catch {
      // ignore
    }

    await page.waitForSelector(
      'input[name="loginName"], input[type="email"], #username',
      { timeout: 10000 }
    );

    await page.fill(
      'input[name="loginName"], input[type="email"], #username',
      email
    );
    await page.fill(
      'input[name="password"], input[type="password"], #password',
      password
    );

    await Promise.all([
      page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 30000 }),
      page.click(
        'button[type="submit"], input[type="submit"], button:has-text("Log in"), button:has-text("Sign in")'
      ),
    ]);

    const currentUrl = page.url();
    if (currentUrl.includes("login") || currentUrl.includes("signin")) {
      const errorText = await page.textContent(
        '.error-message, [role="alert"], .alert-danger'
      );
      return {
        success: false,
        message: errorText ?? "Login failed. Please check your credentials.",
      };
    }

    return { success: true, message: "Successfully logged in to JetBlue." };
  } catch (err) {
    return {
      success: false,
      message: `Login error: ${err instanceof Error ? err.message : String(err)}`,
    };
  }
}

export async function searchFlights(
  page: Page,
  origin: string,
  destination: string,
  date: string,
  passengers: number,
  cabinClass: string
): Promise<object[]> {
  await page.goto("https://www.jetblue.com/", {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });

  // Accept cookies if prompted
  try {
    const cookieBtn = await page.$(
      '[data-testid="cookie-accept"], #onetrust-accept-btn-handler'
    );
    if (cookieBtn) await cookieBtn.click();
  } catch {
    // ignore
  }

  // Fill origin
  await page.click('[data-testid="origin-airport"], input[placeholder*="From"]');
  await page.fill(
    '[data-testid="origin-airport"], input[placeholder*="From"]',
    origin
  );
  await page.waitForTimeout(1000);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");

  // Fill destination
  await page.click(
    '[data-testid="destination-airport"], input[placeholder*="To"]'
  );
  await page.fill(
    '[data-testid="destination-airport"], input[placeholder*="To"]',
    destination
  );
  await page.waitForTimeout(1000);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");

  // Set date
  await page.click(
    '[data-testid="depart-date"], input[placeholder*="Depart"]'
  );
  await page.fill(
    '[data-testid="depart-date"], input[placeholder*="Depart"]',
    date
  );

  // Set passengers
  if (passengers > 1) {
    const passengerSelector =
      '[data-testid="passenger-count"], button:has-text("Passengers")';
    await page.click(passengerSelector);
    for (let i = 1; i < passengers; i++) {
      await page.click(
        '[data-testid="adult-plus"], button[aria-label*="Add adult"]'
      );
    }
  }

  // Set cabin class if not economy
  if (cabinClass.toLowerCase() !== "economy") {
    await page.selectOption(
      'select[name="cabinClass"], [data-testid="cabin-class"]',
      { label: cabinClass }
    );
  }

  // Submit search
  await Promise.all([
    page.waitForNavigation({ waitUntil: "domcontentloaded", timeout: 30000 }),
    page.click(
      'button[type="submit"]:has-text("Search"), button:has-text("Find flights")'
    ),
  ]);

  // Extract flight results
  return extractFlightResults(page);
}

export async function extractFlightResults(page: Page): Promise<object[]> {
  await page.waitForTimeout(2000);

  return page.evaluate(() => {
    const flights: object[] = [];
    const flightCards = document.querySelectorAll(
      '[data-testid="flight-result"], .flight-card, [class*="FlightCard"], [class*="flightCard"]'
    );

    flightCards.forEach((card, index) => {
      const getText = (sel: string) =>
        card.querySelector(sel)?.textContent?.trim() ?? "";

      flights.push({
        id: `flight-${index}`,
        flightNumber:
          getText('[data-testid="flight-number"]') ||
          getText('[class*="flightNumber"]') ||
          getText(".flight-number"),
        origin:
          getText('[data-testid="origin"]') ||
          getText('[class*="origin"]') ||
          getText(".origin"),
        destination:
          getText('[data-testid="destination"]') ||
          getText('[class*="destination"]') ||
          getText(".destination"),
        departureTime:
          getText('[data-testid="depart-time"]') ||
          getText('[class*="departTime"]') ||
          getText(".depart-time"),
        arrivalTime:
          getText('[data-testid="arrive-time"]') ||
          getText('[class*="arriveTime"]') ||
          getText(".arrive-time"),
        duration:
          getText('[data-testid="duration"]') ||
          getText('[class*="duration"]') ||
          getText(".duration"),
        price:
          getText('[data-testid="price"]') ||
          getText('[class*="price"]') ||
          getText(".price"),
        stops:
          getText('[data-testid="stops"]') ||
          getText('[class*="stops"]') ||
          getText(".stops"),
        rawHtml: card.innerHTML.substring(0, 500),
      });
    });

    return flights;
  });
}

export async function getBookingDetails(
  page: Page,
  confirmationCode: string
): Promise<object> {
  await page.goto(
    `https://www.jetblue.com/manage-trips/trip-details?confirmation=${confirmationCode}`,
    { waitUntil: "domcontentloaded", timeout: 30000 }
  );

  await page.waitForTimeout(2000);

  return page.evaluate(() => {
    const getText = (sel: string) =>
      document.querySelector(sel)?.textContent?.trim() ?? "";

    return {
      confirmationCode:
        getText('[data-testid="confirmation-code"]') ||
        getText('[class*="confirmationCode"]'),
      passengerName:
        getText('[data-testid="passenger-name"]') ||
        getText('[class*="passengerName"]'),
      flightNumber:
        getText('[data-testid="flight-number"]') ||
        getText('[class*="flightNumber"]'),
      origin:
        getText('[data-testid="origin"]') || getText('[class*="origin"]'),
      destination:
        getText('[data-testid="destination"]') ||
        getText('[class*="destination"]'),
      departureDate:
        getText('[data-testid="departure-date"]') ||
        getText('[class*="departureDate"]'),
      departureTime:
        getText('[data-testid="departure-time"]') ||
        getText('[class*="departureTime"]'),
      arrivalTime:
        getText('[data-testid="arrival-time"]') ||
        getText('[class*="arrivalTime"]'),
      cabinClass:
        getText('[data-testid="cabin-class"]') ||
        getText('[class*="cabinClass"]'),
      seatAssignment:
        getText('[data-testid="seat"]') || getText('[class*="seat"]'),
      status:
        getText('[data-testid="booking-status"]') ||
        getText('[class*="bookingStatus"]'),
      pageTitle: document.title,
      pageUrl: window.location.href,
    };
  });
}

export async function getSeatMap(
  page: Page,
  flightId: string
): Promise<object[]> {
  await page.waitForTimeout(1000);

  return page.evaluate(() => {
    const seats: object[] = [];
    const seatEls = document.querySelectorAll(
      '[data-testid*="seat"], [class*="seat-"], [class*="Seat"]'
    );

    seatEls.forEach((el) => {
      const seatNum =
        el.getAttribute("data-seat") ||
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

export async function getTrueBlueBalance(page: Page): Promise<object> {
  await page.goto("https://www.jetblue.com/trueblue/account-summary", {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });

  await page.waitForTimeout(2000);

  return page.evaluate(() => {
    const getText = (sel: string) =>
      document.querySelector(sel)?.textContent?.trim() ?? "";

    return {
      points:
        getText('[data-testid="points-balance"]') ||
        getText('[class*="pointsBalance"]') ||
        getText('[class*="points-balance"]'),
      memberName:
        getText('[data-testid="member-name"]') ||
        getText('[class*="memberName"]'),
      memberSince:
        getText('[data-testid="member-since"]') ||
        getText('[class*="memberSince"]'),
      tier:
        getText('[data-testid="mosaic-status"]') ||
        getText('[class*="mosaicStatus"]') ||
        getText('[class*="tier"]'),
      pageUrl: window.location.href,
    };
  });
}

export async function getUpcomingTrips(page: Page): Promise<object[]> {
  await page.goto("https://www.jetblue.com/manage-trips", {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });

  await page.waitForTimeout(2000);

  return page.evaluate(() => {
    const trips: object[] = [];
    const tripCards = document.querySelectorAll(
      '[data-testid="trip-card"], [class*="tripCard"], [class*="trip-card"]'
    );

    tripCards.forEach((card) => {
      const getText = (sel: string) =>
        card.querySelector(sel)?.textContent?.trim() ?? "";

      trips.push({
        confirmationCode:
          getText('[data-testid="confirmation"]') ||
          getText('[class*="confirmation"]'),
        destination:
          getText('[data-testid="destination"]') ||
          getText('[class*="destination"]'),
        departureDate:
          getText('[data-testid="departure-date"]') ||
          getText('[class*="departureDate"]'),
        flightNumber:
          getText('[data-testid="flight-number"]') ||
          getText('[class*="flightNumber"]'),
        status:
          getText('[data-testid="status"]') || getText('[class*="status"]'),
      });
    });

    return trips;
  });
}

export async function getFlightStatus(
  page: Page,
  flightNumber: string,
  date: string
): Promise<object> {
  const encodedFlight = encodeURIComponent(flightNumber);
  const encodedDate = encodeURIComponent(date);
  await page.goto(
    `https://www.jetblue.com/flight-status?flight=${encodedFlight}&date=${encodedDate}`,
    { waitUntil: "domcontentloaded", timeout: 30000 }
  );

  await page.waitForTimeout(2000);

  return page.evaluate((fn) => {
    const getText = (sel: string) =>
      document.querySelector(sel)?.textContent?.trim() ?? "";

    return {
      flightNumber: fn,
      status:
        getText('[data-testid="flight-status"]') ||
        getText('[class*="flightStatus"]') ||
        getText("[class*='status']"),
      gate:
        getText('[data-testid="gate"]') ||
        getText('[class*="gate"]'),
      terminal:
        getText('[data-testid="terminal"]') ||
        getText('[class*="terminal"]'),
      scheduledDeparture:
        getText('[data-testid="scheduled-departure"]') ||
        getText('[class*="scheduledDeparture"]'),
      estimatedDeparture:
        getText('[data-testid="estimated-departure"]') ||
        getText('[class*="estimatedDeparture"]'),
      scheduledArrival:
        getText('[data-testid="scheduled-arrival"]') ||
        getText('[class*="scheduledArrival"]'),
      estimatedArrival:
        getText('[data-testid="estimated-arrival"]') ||
        getText('[class*="estimatedArrival"]'),
      origin:
        getText('[data-testid="origin"]') || getText('[class*="origin"]'),
      destination:
        getText('[data-testid="destination"]') ||
        getText('[class*="destination"]'),
      pageUrl: window.location.href,
      pageTitle: document.title,
    };
  }, flightNumber);
}
