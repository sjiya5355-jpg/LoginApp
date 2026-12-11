const swaggerSpec = {
  openapi: "3.0.0",
  info: {
    title: "Employee Leave Management API",
    version: "1.0.0",
    description: "APIs for employees, leaves, approvals and reports",
  },
  servers: [{ url: "https://loginapp-backend-pbqd.onrender.com/api" }],
  components: {
    securitySchemes: {
      bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
    },
  },
  security: [{ bearerAuth: [] }],
  paths: {
    "/api/auth/login": {
      post: {
        tags: ["Auth"],
        summary: "Login and get a token",
        security: [],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  email: { type: "string", example: "john@example.com" },
                  password: { type: "string", example: "123456" },
                },
              },
            },
          },
        },
        responses: { 200: { description: "Login successful" } },
      },
    },
    "/api/leaves/types": {
      get: {
        tags: ["Leaves"],
        summary: "List all leave types",
        responses: { 200: { description: "OK" } },
      },
    },
    "/api/leaves/balance": {
      get: {
        tags: ["Leaves"],
        summary: "My leave balance",
        responses: { 200: { description: "OK" } },
      },
    },
    "/api/leaves/my": {
      get: {
        tags: ["Leaves"],
        summary: "My leave history",
        responses: { 200: { description: "OK" } },
      },
    },
    "/api/leaves/apply": {
      post: {
        tags: ["Leaves"],
        summary: "Apply for leave",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: {
                  leave_type_id: { type: "integer", example: 1 },
                  from_date: { type: "string", example: "2026-12-20" },
                  to_date: { type: "string", example: "2026-12-22" },
                  reason: { type: "string", example: "Family function" },
                },
              },
            },
          },
        },
        responses: {
          201: { description: "Leave applied" },
          400: { description: "Validation error or not enough balance" },
        },
      },
    },
    "/api/leaves/pending": {
      get: {
        tags: ["Approvals"],
        summary: "Pending leaves (manager, hr, admin)",
        responses: { 200: { description: "OK" }, 403: { description: "Forbidden" } },
      },
    },
    "/api/leaves/{id}/approve": {
      put: {
        tags: ["Approvals"],
        summary: "Approve a leave (manager, hr, admin)",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Leave Approved" } },
      },
    },
    "/api/leaves/{id}/reject": {
      put: {
        tags: ["Approvals"],
        summary: "Reject a leave (manager, hr, admin)",
        parameters: [{ name: "id", in: "path", required: true, schema: { type: "integer" } }],
        responses: { 200: { description: "Leave Rejected" } },
      },
    },
    "/api/employees": {
      get: {
        tags: ["Employees"],
        summary: "List all employees",
        responses: { 200: { description: "OK" } },
      },
    },
    "/api/departments": {
      get: {
        tags: ["Departments"],
        summary: "List all departments",
        responses: { 200: { description: "OK" } },
      },
    },
    "/api/skills": {
      get: {
        tags: ["Skills"],
        summary: "List all skills",
        responses: { 200: { description: "OK" } },
      },
    },
    "/api/dashboard/stats": {
      get: {
        tags: ["Dashboard"],
        summary: "Dashboard numbers",
        responses: { 200: { description: "OK" } },
      },
    },
    "/api/reports": {
      get: {
        tags: ["Reports"],
        summary: "HR reports (hr, admin)",
        responses: { 200: { description: "OK" }, 403: { description: "Forbidden" } },
      },
    },
  },
};

module.exports = swaggerSpec;