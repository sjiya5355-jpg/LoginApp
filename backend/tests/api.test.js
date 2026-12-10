// the database is replaced by a fake one, so tests need no real database
jest.mock("../config/prisma", () => ({
  users: {
    findUnique: jest.fn().mockResolvedValue(null),
    findFirst: jest.fn().mockResolvedValue(null),
  },
}));

const request = require("supertest");
const app = require("../server");

describe("Login API", () => {
  test("wrong credentials do not give a token", async () => {
    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "nobody@isoftzone.com", password: "wrong" });

    expect([400, 401, 404, 422]).toContain(res.statusCode);
    expect(res.body.accessToken).toBeUndefined();
  });
});

describe("Employee API", () => {
  test("needs a token (401)", async () => {
    const res = await request(app).get("/api/employees");
    expect(res.statusCode).toBe(401);
  });

  test("versioned URL exists too (401, not 404)", async () => {
    const res = await request(app).get("/api/v1/employees");
    expect(res.statusCode).toBe(401);
  });
});

describe("Leave API", () => {
  test("apply leave needs a token (401)", async () => {
    const res = await request(app).post("/api/leaves/apply").send({});
    expect(res.statusCode).toBe(401);
  });
});

describe("Unknown route", () => {
  test("returns 404 with a message", async () => {
    const res = await request(app).get("/api/does-not-exist");
    expect(res.statusCode).toBe(404);
    expect(res.body.message).toMatch(/Route not found/);
  });
});