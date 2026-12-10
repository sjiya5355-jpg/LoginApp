const { applyLeaveSchema } = require("../validators/leave.validator");
const { createEmployeeSchema } = require("../validators/employee.validator");
const { createSchema } = require("../validators/asset.validator");

describe("Leave validator", () => {
  test("valid leave passes", () => {
    const { error } = applyLeaveSchema.validate({
      leave_type_id: 1,
      from_date: "2026-12-20",
      to_date: "2026-12-22",
      reason: "Family function",
    });
    expect(error).toBeUndefined();
  });

  test("to date before from date fails", () => {
    const { error } = applyLeaveSchema.validate({
      leave_type_id: 1,
      from_date: "2026-12-22",
      to_date: "2026-12-20",
      reason: "Family function",
    });
    expect(error.message).toBe("To date cannot be before from date");
  });

  test("very short reason fails", () => {
    const { error } = applyLeaveSchema.validate({
      leave_type_id: 1,
      from_date: "2026-12-20",
      to_date: "2026-12-22",
      reason: "ab",
    });
    expect(error).toBeDefined();
  });
});

describe("Employee validator", () => {
  test("wrong phone fails", () => {
    const { error } = createEmployeeSchema.validate({
      department_id: 1,
      designation: "Developer",
      phone: "123",
    });
    expect(error.message).toBe("Phone must be exactly 10 digits");
  });

  test("10 digit phone passes", () => {
    const { error } = createEmployeeSchema.validate({
      department_id: 1,
      designation: "Developer",
      phone: "9876543210",
      salary: 45000,
    });
    expect(error).toBeUndefined();
  });
});

describe("Asset validator", () => {
  test("negative cost fails", () => {
    const { error } = createSchema.validate({
      asset_code: "LAP-009",
      asset_name: "Laptop",
      asset_type: "Laptop",
      purchase_date: "2026-01-01",
      purchase_cost: -5,
    });
    expect(error).toBeDefined();
  });
});