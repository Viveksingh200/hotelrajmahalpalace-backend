import { after, before, describe, it } from "node:test";
import assert from "node:assert/strict";
import { startTestContext } from "./helpers/testServer.js";

describe("Calls, Inventory, Employees, Bank Accounts & Reports APIs", () => {
  let ctx;
  let token;

  before(async () => {
    ctx = await startTestContext();
    token = await ctx.loginAs();
  });

  after(async () => {
    await ctx.cleanup();
  });

  it("Calls API: GET /api/calls and PATCH /api/calls/:id", async () => {
    const listRes = await ctx
      .request()
      .get("/api/calls?tab=Needs+callback")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.data.counts.missed >= 2);

    const badPatch = await ctx
      .request()
      .patch("/api/calls/CALL-001")
      .set("Authorization", `Bearer ${token}`)
      .send({ callbackStatus: "InvalidStatus" });
    assert.equal(badPatch.status, 400);

    const patchRes = await ctx
      .request()
      .patch("/api/calls/CALL-001")
      .set("Authorization", `Bearer ${token}`)
      .send({ callbackStatus: "Resolved", notes: "Quote sent on WhatsApp" });
    assert.equal(patchRes.status, 200);
    assert.equal(patchRes.body.data.callbackStatus, "Resolved");
  });

  it("Inventory API: GET, POST, PATCH delta, POST restock & DELETE", async () => {
    const listRes = await ctx
      .request()
      .get("/api/inventory")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.data.metrics.needRestockCount >= 1);

    const badItem = await ctx
      .request()
      .post("/api/inventory")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "X", currentStock: -5, requiredQty: 0 });
    assert.equal(badItem.status, 400);

    const createRes = await ctx
      .request()
      .post("/api/inventory")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Saffron Strands",
        department: "Restaurant",
        category: "Spices",
        currentStock: 2,
        requiredQty: 10,
        unit: "boxes",
      });
    assert.equal(createRes.status, 201);
    const id = createRes.body.data.id;

    const deltaRes = await ctx
      .request()
      .patch(`/api/inventory/${id}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ delta: 3 });
    assert.equal(deltaRes.status, 200);
    assert.equal(deltaRes.body.data.currentStock, 5);

    const restockRes = await ctx
      .request()
      .post(`/api/inventory/${id}/restock`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(restockRes.status, 200);
    assert.equal(restockRes.body.data.currentStock, 10);

    const delRes = await ctx
      .request()
      .delete(`/api/inventory/${id}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delRes.status, 200);
  });

  it("Employees API: GET, POST, PATCH, attendance, salary toggle & DELETE", async () => {
    const listRes = await ctx
      .request()
      .get("/api/employees")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.data.metrics.total >= 4);

    const badEmp = await ctx
      .request()
      .post("/api/employees")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "A" });
    assert.equal(badEmp.status, 400);

    const createRes = await ctx
      .request()
      .post("/api/employees")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Neha Rathore",
        roleTitle: "Pastry Chef",
        department: "Restaurant & Kitchen",
        duties: "Breakfast viennoiserie & desserts",
        phone: "+91 98290 99881",
        monthlySalary: 32000,
        attendanceToday: "Absent",
      });
    assert.equal(createRes.status, 201);
    const empId = createRes.body.data.id;
    assert.equal(createRes.body.data.daysPresent, 0);

    const attRes = await ctx
      .request()
      .patch(`/api/employees/${empId}/attendance`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "Present" });
    assert.equal(attRes.status, 200);
    assert.equal(attRes.body.data.daysPresent, 1);

    const salRes = await ctx
      .request()
      .post(`/api/employees/${empId}/salary/toggle`)
      .set("Authorization", `Bearer ${token}`)
      .send({});
    assert.equal(salRes.status, 200);
    assert.equal(salRes.body.data.salaryStatus, "Paid");

    const delRes = await ctx
      .request()
      .delete(`/api/employees/${empId}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delRes.status, 200);
  });

  it("Accounts API: gross/net payouts, IFSC Yup check, primary & app ownership transfer, and delete guard", async () => {
    const netRes = await ctx
      .request()
      .get("/api/accounts?payoutMode=net")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(netRes.status, 200);
    const grossRes = await ctx
      .request()
      .get("/api/accounts?payoutMode=gross")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(grossRes.status, 200);
    assert.ok(
      grossRes.body.data.summary.grandTotalEarned >
        netRes.body.data.summary.grandTotalEarned
    );

    const badBank = await ctx
      .request()
      .post("/api/accounts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        bankName: "SBI",
        accountLast4: "12",
        ifsc: "BAD",
      });
    assert.equal(badBank.status, 400);

    const createRes = await ctx
      .request()
      .post("/api/accounts")
      .set("Authorization", `Bearer ${token}`)
      .send({
        bankName: "Axis Bank",
        accountLast4: "7766",
        ifsc: "UTIB0000123",
        attachedApps: ["Airbnb"],
        isPrimary: true,
      });
    assert.equal(createRes.status, 201);
    const bankId = createRes.body.data.id;

    // Verify primary and Airbnb ownership moved away from older accounts
    const verifyRes = await ctx
      .request()
      .get("/api/accounts")
      .set("Authorization", `Bearer ${token}`);
    const icici = verifyRes.body.data.accounts.find((a) => a.id === "BNK-02");
    assert.equal(icici.attachedApps.includes("Airbnb"), false);

    const patchBank = await ctx
      .request()
      .patch(`/api/accounts/${bankId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ bankName: "Axis Corporate" });
    assert.equal(patchBank.status, 200);
    assert.equal(patchBank.body.data.bankName, "Axis Corporate");

    const delRes = await ctx
      .request()
      .delete(`/api/accounts/${bankId}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delRes.status, 200);
  });

  it("Reports & Invoices API: summary, list, create with GST calculation, and toggle Paid/Pending", async () => {
    const sumRes = await ctx
      .request()
      .get("/api/reports/summary?period=month")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(sumRes.status, 200);
    assert.ok(sumRes.body.data.bookingRevenue > 0);

    const badInv = await ctx
      .request()
      .post("/api/reports/invoices")
      .set("Authorization", `Bearer ${token}`)
      .send({ customerName: "Test", reference: "T-01", items: [] });
    assert.equal(badInv.status, 400);

    const createInv = await ctx
      .request()
      .post("/api/reports/invoices")
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "Restaurant",
        customerName: "Table T-07 · Walk-in",
        reference: "ORD-199",
        taxRate: 5,
        status: "Pending",
        items: [{ name: "Ker Sangri Platter", qty: 2, rate: 500 }],
      });
    assert.equal(createInv.status, 201);
    assert.equal(createInv.body.data.subtotal, 1000);
    assert.equal(createInv.body.data.taxAmount, 50);
    assert.equal(createInv.body.data.totalAmount, 1050);

    const toggleRes = await ctx
      .request()
      .patch(`/api/reports/invoices/${createInv.body.data.id}/toggle-paid`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(toggleRes.status, 200);
    assert.equal(toggleRes.body.data.status, "Paid");

    const listInv = await ctx
      .request()
      .get("/api/reports/invoices?type=Restaurant")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(listInv.status, 200);
    assert.ok(listInv.body.data.length >= 2);
  });

  it("Expenses API & Inventory Purchase Restock: separates Restaurant vs Hotel spend without altering Booking Revenue", async () => {
    // Baseline booking revenue & cash balance before recording expenses
    const accountsBefore = await ctx
      .request()
      .get("/api/accounts?payoutMode=net")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(accountsBefore.status, 200);
    const baselineCash = accountsBefore.body.data.summary.walkInCashTotal;
    const baselineGrand = accountsBefore.body.data.summary.grandTotalEarned;

    // Separated Restaurant vs Hotel initial seeded metrics
    const expList = await ctx
      .request()
      .get("/api/expenses")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(expList.status, 200);
    assert.equal(expList.body.data.metrics.restaurantSpend, 18680);
    assert.equal(expList.body.data.metrics.hotelSpend, 30320);

    // Yup rejects negative amount or invalid department
    const badExp = await ctx
      .request()
      .post("/api/expenses")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Invalid",
        department: "Spa",
        category: "Other",
        amount: -100,
        date: "29-11-2026",
      });
    assert.equal(badExp.status, 400);

    // Create manual Hotel Operational Bill
    const createHotelExp = await ctx
      .request()
      .post("/api/expenses")
      .set("Authorization", `Bearer ${token}`)
      .send({
        title: "Property Solar Inverter Service",
        department: "Hotel",
        category: "Maintenance & Repairs",
        entryType: "Operational Bill",
        amount: 4500,
        date: "2026-11-29",
        supplier: "Mewar Power Care",
        paymentMethod: "UPI / Bank",
        paymentStatus: "Pending",
      });
    assert.equal(createHotelExp.status, 201);
    const createdExpId = createHotelExp.body.data.id;

    // Restock Restaurant Stock STK-101 with purchase cost + optional receipt -> logs Restaurant Inventory Purchase automatically
    const restockWithSpend = await ctx
      .request()
      .post("/api/inventory/STK-101/restock")
      .set("Authorization", `Bearer ${token}`)
      .send({
        qtyPurchased: 10,
        totalAmount: 1400,
        date: "2026-11-29",
        supplier: "Udaipur Agro Foods",
        paymentMethod: "Cash",
        paymentStatus: "Paid",
        receiptUrl: "https://cdn.example.com/receipts/uaf-889.jpg",
        receiptName: "uaf-889.jpg",
      });
    assert.equal(restockWithSpend.status, 200);
    assert.equal(restockWithSpend.body.data.currentStock, 28);
    assert.equal(restockWithSpend.body.data.loggedExpense.department, "Restaurant");
    assert.equal(
      restockWithSpend.body.data.loggedExpense.entryType,
      "Inventory Purchase"
    );
    assert.equal(restockWithSpend.body.data.loggedExpense.amount, 1400);
    assert.equal(
      restockWithSpend.body.data.loggedExpense.receiptName,
      "uaf-889.jpg"
    );

    // Toggle Created Hotel Bill Paid -> clean 200
    const togglePaid = await ctx
      .request()
      .patch(`/api/expenses/${createdExpId}/toggle-paid`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(togglePaid.status, 200);
    assert.equal(togglePaid.body.data.paymentStatus, "Paid");

    // Verify separated totals updated independently
    const expAfter = await ctx
      .request()
      .get("/api/expenses")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(expAfter.body.data.metrics.restaurantSpend, 18680 + 1400);
    assert.equal(expAfter.body.data.metrics.hotelSpend, 30320 + 4500);

    // Booking Revenue / Bank & Cash Vault totals MUST stay completely untouched
    const accountsAfter = await ctx
      .request()
      .get("/api/accounts?payoutMode=net")
      .set("Authorization", `Bearer ${token}`);
    assert.equal(accountsAfter.body.data.summary.walkInCashTotal, baselineCash);
    assert.equal(accountsAfter.body.data.summary.grandTotalEarned, baselineGrand);

    // Clean delete test expense
    const delExp = await ctx
      .request()
      .delete(`/api/expenses/${createdExpId}`)
      .set("Authorization", `Bearer ${token}`);
    assert.equal(delExp.status, 200);
  });
});
