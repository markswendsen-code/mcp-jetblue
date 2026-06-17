#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const index_js_1 = require("@modelcontextprotocol/sdk/server/index.js");
const stdio_js_1 = require("@modelcontextprotocol/sdk/server/stdio.js");
const types_js_1 = require("@modelcontextprotocol/sdk/types.js");
const zod_1 = require("zod");
const browser_js_1 = require("./browser.js");
const server = new index_js_1.Server({
    name: "@striderlabs/mcp-jetblue",
    version: "1.0.0",
}, {
    capabilities: {
        tools: {},
    },
});
// Tool definitions
server.setRequestHandler(types_js_1.ListToolsRequestSchema, async () => ({
    tools: [
        {
            name: "jetblue_login",
            description: "Log in to JetBlue TrueBlue account with email and password. Must be called before using account-specific tools.",
            inputSchema: {
                type: "object",
                properties: {
                    email: {
                        type: "string",
                        description: "JetBlue TrueBlue account email address",
                    },
                    password: {
                        type: "string",
                        description: "JetBlue TrueBlue account password",
                    },
                },
                required: ["email", "password"],
            },
        },
        {
            name: "jetblue_search_flights",
            description: "Search for available JetBlue flights between two airports on a specific date.",
            inputSchema: {
                type: "object",
                properties: {
                    origin: {
                        type: "string",
                        description: "Origin airport code (e.g., 'JFK', 'BOS', 'LAX')",
                    },
                    destination: {
                        type: "string",
                        description: "Destination airport code (e.g., 'MCO', 'FLL', 'SFO')",
                    },
                    date: {
                        type: "string",
                        description: "Travel date in MM/DD/YYYY format",
                    },
                    passengers: {
                        type: "number",
                        description: "Number of passengers (default: 1)",
                        default: 1,
                    },
                    cabin_class: {
                        type: "string",
                        description: "Cabin class: 'Economy', 'Even More Space', or 'Mint'",
                        default: "Economy",
                    },
                },
                required: ["origin", "destination", "date"],
            },
        },
        {
            name: "jetblue_get_flight_details",
            description: "Get detailed information about a specific flight by its ID (from search results).",
            inputSchema: {
                type: "object",
                properties: {
                    flight_id: {
                        type: "string",
                        description: "Flight ID from search results (e.g., 'flight-0', 'B61234')",
                    },
                },
                required: ["flight_id"],
            },
        },
        {
            name: "jetblue_select_flight",
            description: "Select a specific flight from search results to proceed with booking.",
            inputSchema: {
                type: "object",
                properties: {
                    flight_id: {
                        type: "string",
                        description: "Flight ID to select from search results",
                    },
                },
                required: ["flight_id"],
            },
        },
        {
            name: "jetblue_get_seat_map",
            description: "Get the seat map for a specific flight showing available and occupied seats.",
            inputSchema: {
                type: "object",
                properties: {
                    flight_id: {
                        type: "string",
                        description: "Flight ID to retrieve seat map for",
                    },
                },
                required: ["flight_id"],
            },
        },
        {
            name: "jetblue_select_seat",
            description: "Select a specific seat on a flight. Premium seats may incur a charge. Set confirm to false (default) for a preview, or true to actually select.",
            inputSchema: {
                type: "object",
                properties: {
                    flight_id: {
                        type: "string",
                        description: "Flight ID for seat selection",
                    },
                    seat: {
                        type: "string",
                        description: "Seat number to select (e.g., '12A', '15C', '3F')",
                    },
                    confirm: {
                        type: "boolean",
                        description: "If false (default), returns a preview and does NOT select the seat. If true, selects/confirms the seat (premium seats may be charged).",
                        default: false,
                    },
                },
                required: ["flight_id", "seat"],
            },
        },
        {
            name: "jetblue_get_booking",
            description: "Retrieve booking details for a specific reservation using the confirmation code.",
            inputSchema: {
                type: "object",
                properties: {
                    confirmation_code: {
                        type: "string",
                        description: "JetBlue booking confirmation code (6-character alphanumeric)",
                    },
                },
                required: ["confirmation_code"],
            },
        },
        {
            name: "jetblue_check_in",
            description: "Check in for a flight using the confirmation code. Available 24 hours before departure.",
            inputSchema: {
                type: "object",
                properties: {
                    confirmation_code: {
                        type: "string",
                        description: "JetBlue booking confirmation code",
                    },
                },
                required: ["confirmation_code"],
            },
        },
        {
            name: "jetblue_get_trueblue_balance",
            description: "Get the current TrueBlue points balance and account information. Requires login.",
            inputSchema: {
                type: "object",
                properties: {},
                required: [],
            },
        },
        {
            name: "jetblue_get_upcoming_trips",
            description: "Get a list of all upcoming trips for the logged-in TrueBlue account.",
            inputSchema: {
                type: "object",
                properties: {},
                required: [],
            },
        },
        {
            name: "jetblue_cancel_booking",
            description: "Cancel a flight booking using the confirmation code. This action is irreversible. Set confirm to false (default) for a preview, or true to actually cancel.",
            inputSchema: {
                type: "object",
                properties: {
                    confirmation_code: {
                        type: "string",
                        description: "JetBlue booking confirmation code to cancel",
                    },
                    confirm: {
                        type: "boolean",
                        description: "If false (default), returns a preview and does NOT cancel. If true, cancels the booking (irreversible).",
                        default: false,
                    },
                },
                required: ["confirmation_code"],
            },
        },
        {
            name: "jetblue_get_flight_status",
            description: "Get real-time status of a JetBlue flight by flight number and date.",
            inputSchema: {
                type: "object",
                properties: {
                    flight_number: {
                        type: "string",
                        description: "JetBlue flight number (e.g., 'B61234', '1234')",
                    },
                    date: {
                        type: "string",
                        description: "Flight date in MM/DD/YYYY format",
                    },
                },
                required: ["flight_number", "date"],
            },
        },
    ],
}));
// Tool handlers
server.setRequestHandler(types_js_1.CallToolRequestSchema, async (request) => {
    const { name, arguments: args } = request.params;
    try {
        switch (name) {
            case "jetblue_login": {
                const schema = zod_1.z.object({
                    email: zod_1.z.string().email(),
                    password: zod_1.z.string().min(1),
                });
                const { email, password } = schema.parse(args);
                const { page } = await (0, browser_js_1.launchBrowser)(true);
                const result = await (0, browser_js_1.login)(page, email, password);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(result, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_search_flights": {
                const schema = zod_1.z.object({
                    origin: zod_1.z.string().min(2),
                    destination: zod_1.z.string().min(2),
                    date: zod_1.z.string().min(1),
                    passengers: zod_1.z.number().int().min(1).default(1),
                    cabin_class: zod_1.z.string().default("Economy"),
                });
                const { origin, destination, date, passengers, cabin_class } = schema.parse(args);
                const { page } = await (0, browser_js_1.getSession)();
                const flights = await (0, browser_js_1.searchFlights)(page, origin, destination, date, passengers, cabin_class);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({
                                success: true,
                                count: flights.length,
                                flights,
                                searchParams: { origin, destination, date, passengers, cabin_class },
                            }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_get_flight_details": {
                const schema = zod_1.z.object({ flight_id: zod_1.z.string().min(1) });
                const { flight_id } = schema.parse(args);
                const { page } = await (0, browser_js_1.getSession)();
                const currentUrl = page.url();
                // Extract from current search results page
                const details = await page.evaluate((fid) => {
                    const cards = document.querySelectorAll('[data-testid="flight-result"], .flight-card, [class*="FlightCard"]');
                    const index = parseInt(fid.replace("flight-", ""), 10);
                    const card = cards[index];
                    if (!card)
                        return null;
                    const getText = (sel) => card.querySelector(sel)?.textContent?.trim() ?? "";
                    return {
                        id: fid,
                        flightNumber: getText('[data-testid="flight-number"]') ||
                            getText('[class*="flightNumber"]'),
                        origin: getText('[data-testid="origin"]'),
                        destination: getText('[data-testid="destination"]'),
                        departureTime: getText('[data-testid="depart-time"]'),
                        arrivalTime: getText('[data-testid="arrive-time"]'),
                        duration: getText('[data-testid="duration"]'),
                        stops: getText('[data-testid="stops"]'),
                        prices: Array.from(card.querySelectorAll('[class*="price"], [data-testid*="price"]')).map((el) => el.textContent?.trim()),
                        amenities: Array.from(card.querySelectorAll('[class*="amenity"], [data-testid*="amenity"]')).map((el) => el.textContent?.trim()),
                        sourceUrl: window.location.href,
                    };
                }, flight_id);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(details ?? { error: `Flight ${flight_id} not found`, currentUrl }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_select_flight": {
                const schema = zod_1.z.object({ flight_id: zod_1.z.string().min(1) });
                const { flight_id } = schema.parse(args);
                const { page } = await (0, browser_js_1.getSession)();
                const index = parseInt(flight_id.replace("flight-", ""), 10);
                const selected = await page.evaluate((idx) => {
                    const buttons = document.querySelectorAll('button[data-testid*="select"], button:has-text("Select"), button[class*="select"]');
                    const btn = buttons[idx];
                    if (btn) {
                        btn.click();
                        return { success: true, buttonText: btn.textContent?.trim() };
                    }
                    return { success: false, message: "Select button not found" };
                }, index);
                if (selected && selected.success) {
                    await page.waitForTimeout(2000);
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({
                                ...selected,
                                flight_id,
                                currentUrl: page.url(),
                            }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_get_seat_map": {
                const schema = zod_1.z.object({ flight_id: zod_1.z.string().min(1) });
                const { flight_id } = schema.parse(args);
                const { page } = await (0, browser_js_1.getSession)();
                const seats = await (0, browser_js_1.getSeatMap)(page, flight_id);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({
                                success: true,
                                flight_id,
                                totalSeats: seats.length,
                                availableSeats: seats.filter((s) => s.available).length,
                                seats,
                                currentUrl: page.url(),
                            }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_select_seat": {
                const schema = zod_1.z.object({
                    flight_id: zod_1.z.string().min(1),
                    seat: zod_1.z.string().min(1),
                    confirm: zod_1.z.boolean().default(false),
                });
                const { flight_id, seat, confirm } = schema.parse(args);
                if (!confirm) {
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify({
                                    preview: true,
                                    executed: false,
                                    action: "select_seat",
                                    flight_id,
                                    seat,
                                    message: `PREVIEW ONLY — no seat selected. This will select seat ${seat} on flight ${flight_id} (premium seats may be charged). Re-call jetblue_select_seat with confirm:true to execute.`,
                                }, null, 2),
                            },
                        ],
                    };
                }
                const { page } = await (0, browser_js_1.getSession)();
                const result = await page.evaluate((seatNum) => {
                    const seatEl = document.querySelector(`[data-seat="${seatNum}"], [data-testid="seat-${seatNum}"], [aria-label*="${seatNum}"]`);
                    if (seatEl && !seatEl.hasAttribute("disabled")) {
                        seatEl.click();
                        return { success: true, seat: seatNum };
                    }
                    return {
                        success: false,
                        message: `Seat ${seatNum} not found or unavailable`,
                    };
                }, seat);
                if (result && result.success) {
                    await page.waitForTimeout(1000);
                    // Try confirming seat selection
                    try {
                        await page.click('button:has-text("Confirm"), button:has-text("Save seat")');
                    }
                    catch {
                        // ignore if no confirm button
                    }
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({ ...result, flight_id }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_get_booking": {
                const schema = zod_1.z.object({ confirmation_code: zod_1.z.string().min(1) });
                const { confirmation_code } = schema.parse(args);
                const { page } = await (0, browser_js_1.getSession)();
                const booking = await (0, browser_js_1.getBookingDetails)(page, confirmation_code);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({ success: true, booking }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_check_in": {
                const schema = zod_1.z.object({ confirmation_code: zod_1.z.string().min(1) });
                const { confirmation_code } = schema.parse(args);
                const { page } = await (0, browser_js_1.getSession)();
                await page.goto(`https://www.jetblue.com/check-in?confirmation=${confirmation_code}`, { waitUntil: "domcontentloaded", timeout: 30000 });
                await page.waitForTimeout(2000);
                // Try to click check-in button
                let checkInResult = { attempted: true };
                try {
                    const checkInBtn = await page.$('button:has-text("Check in"), button[data-testid*="check-in"]');
                    if (checkInBtn) {
                        await checkInBtn.click();
                        await page.waitForTimeout(2000);
                        checkInResult = {
                            attempted: true,
                            clicked: true,
                            currentUrl: page.url(),
                        };
                    }
                    else {
                        checkInResult = {
                            attempted: true,
                            clicked: false,
                            message: "Check-in button not found. May already be checked in or check-in not yet available.",
                            currentUrl: page.url(),
                        };
                    }
                }
                catch (err) {
                    checkInResult = {
                        attempted: true,
                        error: err instanceof Error ? err.message : String(err),
                    };
                }
                const pageContent = await page.evaluate(() => {
                    const getText = (sel) => document.querySelector(sel)?.textContent?.trim() ?? "";
                    return {
                        status: getText('[data-testid="checkin-status"]') ||
                            getText('[class*="checkinStatus"]'),
                        boardingPass: getText('[data-testid="boarding-pass"]') ||
                            getText('[class*="boardingPass"]'),
                        gate: getText('[data-testid="gate"]'),
                        pageTitle: document.title,
                    };
                });
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({
                                confirmation_code,
                                ...checkInResult,
                                ...pageContent,
                            }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_get_trueblue_balance": {
                const { page } = await (0, browser_js_1.getSession)();
                const balance = await (0, browser_js_1.getTrueBlueBalance)(page);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({ success: true, ...balance }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_get_upcoming_trips": {
                const { page } = await (0, browser_js_1.getSession)();
                const trips = await (0, browser_js_1.getUpcomingTrips)(page);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({
                                success: true,
                                count: trips.length,
                                trips,
                            }, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_cancel_booking": {
                const schema = zod_1.z.object({
                    confirmation_code: zod_1.z.string().min(1),
                    confirm: zod_1.z.boolean().default(false),
                });
                const { confirmation_code, confirm } = schema.parse(args);
                if (!confirm) {
                    return {
                        content: [
                            {
                                type: "text",
                                text: JSON.stringify({
                                    preview: true,
                                    executed: false,
                                    action: "cancel_booking",
                                    confirmation_code,
                                    message: `PREVIEW ONLY — booking not cancelled. This will CANCEL booking ${confirmation_code} (irreversible). Re-call jetblue_cancel_booking with confirm:true to execute.`,
                                }, null, 2),
                            },
                        ],
                    };
                }
                const { page } = await (0, browser_js_1.getSession)();
                await page.goto(`https://www.jetblue.com/manage-trips/cancel?confirmation=${confirmation_code}`, { waitUntil: "domcontentloaded", timeout: 30000 });
                await page.waitForTimeout(2000);
                let cancelResult;
                try {
                    const cancelBtn = await page.$('button:has-text("Cancel flight"), button:has-text("Confirm cancellation"), button[data-testid*="cancel"]');
                    if (cancelBtn) {
                        await cancelBtn.click();
                        await page.waitForTimeout(2000);
                        // Confirm if a second confirmation is needed
                        try {
                            const confirmBtn = await page.$('button:has-text("Yes, cancel"), button:has-text("Confirm")');
                            if (confirmBtn)
                                await confirmBtn.click();
                            await page.waitForTimeout(2000);
                        }
                        catch {
                            // no second confirmation
                        }
                        // VERIFY: read a real cancellation confirmation signal from the page.
                        const verify = await page.evaluate(() => {
                            const body = (document.body.innerText || "").toLowerCase();
                            const confirmEl = document.querySelector('[data-testid*="cancellation-confirmed"], [class*="cancellationConfirmed"], [class*="cancel-success"], [class*="confirmation"]');
                            const errorEl = document.querySelector('[role="alert"], [class*="error"], [class*="Error"]');
                            const confirmed = !!confirmEl ||
                                /cancellation (confirmed|complete)|booking (has been |was )?cancell?ed|your (flight|trip) (has been|is) cancell?ed/.test(body);
                            return {
                                confirmed,
                                errorText: errorEl ? (errorEl.textContent || "").trim() : "",
                            };
                        });
                        cancelResult = verify.confirmed
                            ? {
                                success: true,
                                confirmation_code,
                                message: "Cancellation confirmed on page.",
                                currentUrl: page.url(),
                            }
                            : {
                                success: false,
                                confirmation_code,
                                message: `Could not confirm booking ${confirmation_code} was cancelled.${verify.errorText ? " Page reported: " + verify.errorText + "." : ""} Verify in your JetBlue account before retrying.`,
                                currentUrl: page.url(),
                            };
                    }
                    else {
                        cancelResult = {
                            success: false,
                            confirmation_code,
                            message: "Cancel button not found. Booking may not be cancellable or confirmation code is incorrect.",
                            currentUrl: page.url(),
                            pageTitle: await page.title(),
                        };
                    }
                }
                catch (err) {
                    cancelResult = {
                        success: false,
                        confirmation_code,
                        error: err instanceof Error ? err.message : String(err),
                    };
                }
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify(cancelResult, null, 2),
                        },
                    ],
                };
            }
            case "jetblue_get_flight_status": {
                const schema = zod_1.z.object({
                    flight_number: zod_1.z.string().min(1),
                    date: zod_1.z.string().min(1),
                });
                const { flight_number, date } = schema.parse(args);
                const { page } = await (0, browser_js_1.getSession)();
                const status = await (0, browser_js_1.getFlightStatus)(page, flight_number, date);
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({ success: true, ...status }, null, 2),
                        },
                    ],
                };
            }
            default:
                return {
                    content: [
                        {
                            type: "text",
                            text: JSON.stringify({ error: `Unknown tool: ${name}` }, null, 2),
                        },
                    ],
                    isError: true,
                };
        }
    }
    catch (err) {
        const errorMessage = err instanceof Error ? err.message : String(err);
        return {
            content: [
                {
                    type: "text",
                    text: JSON.stringify({ error: errorMessage, tool: name }, null, 2),
                },
            ],
            isError: true,
        };
    }
});
// Cleanup on exit
process.on("SIGINT", async () => {
    await (0, browser_js_1.closeBrowser)();
    process.exit(0);
});
process.on("SIGTERM", async () => {
    await (0, browser_js_1.closeBrowser)();
    process.exit(0);
});
async function main() {
    const transport = new stdio_js_1.StdioServerTransport();
    await server.connect(transport);
    console.error("JetBlue MCP server running on stdio");
}
main().catch((err) => {
    console.error("Fatal error:", err);
    process.exit(1);
});
//# sourceMappingURL=index.js.map