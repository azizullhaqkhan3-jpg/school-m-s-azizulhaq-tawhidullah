const bcrypt = require("bcrypt");
const prisma = require("./utils/prisma");

const DEFAULT_ADMIN_EMAIL = "admin@school.com";
const DEFAULT_ADMIN_PASSWORD = "admin123";
const DEFAULT_PARENT_EMAIL = "parent@school.com";
const DEFAULT_PARENT_PASSWORD = "parent123";
const DEFAULT_STUDENT_EMAIL = "student@school.com";
const DEFAULT_STUDENT_PASSWORD = "student123";

async function seed() {
  try {
    const adminHash = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 12);
    const parentHash = await bcrypt.hash(DEFAULT_PARENT_PASSWORD, 12);
    const studentHash = await bcrypt.hash(DEFAULT_STUDENT_PASSWORD, 12);

    const admin = await prisma.user.upsert({
      where: { email: DEFAULT_ADMIN_EMAIL },
      update: {
        name: "School Admin",
        password: adminHash,
        role: "ADMIN",
        phone: "+93700000000",
      },
      create: {
        name: "School Admin",
        email: DEFAULT_ADMIN_EMAIL,
        password: adminHash,
        role: "ADMIN",
        phone: "+93700000000",
      },
    });

    const parent = await prisma.user.upsert({
      where: { email: DEFAULT_PARENT_EMAIL },
      update: {
        name: "School Parent",
        password: parentHash,
        role: "PARENT",
        phone: "+93700000001",
      },
      create: {
        name: "School Parent",
        email: DEFAULT_PARENT_EMAIL,
        password: parentHash,
        role: "PARENT",
        phone: "+93700000001",
      },
    });

    const studentUser = await prisma.user.upsert({
      where: { email: DEFAULT_STUDENT_EMAIL },
      update: {
        name: "School Student",
        password: studentHash,
        role: "STUDENT",
        phone: "+93700000002",
      },
      create: {
        name: "School Student",
        email: DEFAULT_STUDENT_EMAIL,
        password: studentHash,
        role: "STUDENT",
        phone: "+93700000002",
      },
    });

    const grade9 = await prisma.schoolClass.upsert({
      where: { name: "Grade 9" },
      update: { description: "Secondary foundation class" },
      create: {
        name: "Grade 9",
        description: "Secondary foundation class",
      },
    });

    const grade9SectionA = await prisma.section.upsert({
      where: {
        name_classId: {
          name: "A",
          classId: grade9.id,
        },
      },
      update: {},
      create: {
        name: "A",
        classId: grade9.id,
      },
    });

    const studentProfile = await prisma.student.upsert({
      where: { userId: studentUser.id },
      update: {
        rollNumber: "S-1001",
        dateOfBirth: new Date("2010-05-15T00:00:00.000Z"),
        gender: "MALE",
        parentName: "School Parent",
        parentPhone: "+93700000001",
        address: "Main Campus, District 1",
        classId: grade9.id,
        sectionId: grade9SectionA.id,
      },
      create: {
        userId: studentUser.id,
        rollNumber: "S-1001",
        dateOfBirth: new Date("2010-05-15T00:00:00.000Z"),
        gender: "MALE",
        parentName: "School Parent",
        parentPhone: "+93700000001",
        address: "Main Campus, District 1",
        classId: grade9.id,
        sectionId: grade9SectionA.id,
      },
    });

    console.log("Seed admin ready:", {
      id: admin.id,
      email: admin.email,
      password: DEFAULT_ADMIN_PASSWORD,
    });

    console.log("Seed parent ready:", {
      id: parent.id,
      email: parent.email,
      password: DEFAULT_PARENT_PASSWORD,
    });

    console.log("Seed student ready:", {
      id: studentUser.id,
      studentProfileId: studentProfile.id,
      email: studentUser.email,
      password: DEFAULT_STUDENT_PASSWORD,
      rollNumber: studentProfile.rollNumber,
      classId: studentProfile.classId,
      sectionId: studentProfile.sectionId,
    });

    return { admin, parent, student: { user: studentUser, profile: studentProfile } };
  } catch (error) {
    console.error("Seed failed:", error);
    throw error;
  }
}

if (require.main === module) {
  seed()
    .catch((error) => {
      process.exitCode = 1;
    })
    .finally(async () => {
      await prisma.$disconnect();
    });
}

module.exports = {
  seed,
  DEFAULT_ADMIN_EMAIL,
  DEFAULT_ADMIN_PASSWORD,
  DEFAULT_PARENT_EMAIL,
  DEFAULT_PARENT_PASSWORD,
  DEFAULT_STUDENT_EMAIL,
  DEFAULT_STUDENT_PASSWORD,
};
