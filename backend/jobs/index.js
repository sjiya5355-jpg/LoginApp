const cron = require("node-cron");
const fs = require("fs");
const path = require("path");
const prisma = require("../config/prisma");
const logger = require("../utils/logger");

// 1. Daily leave report
async function dailyLeaveReport() {
  const pending = await prisma.leave_applications.count({ where: { status: "Pending" } });
  const approved = await prisma.leave_applications.count({ where: { status: "Approved" } });
  const rejected = await prisma.leave_applications.count({ where: { status: "Rejected" } });

  logger.info(`DAILY LEAVE REPORT: pending=${pending}, approved=${approved}, rejected=${rejected}`);
}

// 2. Notification cleanup
async function notificationCleanup() {
  const limit = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  const result = await prisma.notifications.deleteMany({
    where: { is_read: true, created_at: { lt: limit } },
  });

  logger.info(`NOTIFICATION CLEANUP: ${result.count} old notifications deleted`);
}

// 3. Daily backup
async function dailyBackup() {
  const dir = path.join(__dirname, "..", "backups");

  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  const data = {
    departments: await prisma.departments.findMany(),
    skills: await prisma.skills.findMany(),
    employees: await prisma.employee_profiles.findMany(),
    leaves: await prisma.leave_applications.findMany(),
    assets: await prisma.assets.findMany(),
  };

  const file = path.join(dir, `backup-${new Date().toISOString().slice(0, 10)}.json`);

  fs.writeFileSync(file, JSON.stringify(data, null, 2));

  logger.info(`DAILY BACKUP saved: ${file}`);
}

// Safe job execution
const safe = (name, fn) => async () => {
  try {
    await fn();
  } catch (err) {
    logger.error(`JOB ${name} failed: ${err.message}`);
  }
};

function startJobs() {
  cron.schedule("0 9 * * *", safe("dailyLeaveReport", dailyLeaveReport));
  cron.schedule("0 2 * * *", safe("notificationCleanup", notificationCleanup));
  cron.schedule("0 1 * * *", safe("dailyBackup", dailyBackup));

  logger.info("Cron jobs scheduled");
}

module.exports = { startJobs, dailyLeaveReport, notificationCleanup, dailyBackup };