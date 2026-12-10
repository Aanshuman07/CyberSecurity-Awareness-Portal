import { describe, it, expect } from "vitest";
import { coursesData, getCourseById } from "./coursesData";
import { getCourseMaterialById } from "./courseMaterialsRegistry";
import { quizzesData } from "./quizzesData";

describe("courses and quizzes integrity", () => {
  it("contains merged courses including additional specializations", () => {
    expect(coursesData.length).toBeGreaterThanOrEqual(20);
    expect(getCourseById("cybersec-fundamentals")).toBeDefined();
    expect(getCourseById("course-13")).toBeDefined();
    expect(getCourseById("devsecops")).toBeDefined();
    expect(getCourseById("security-architecture")).toBeDefined();
  });

  it("has unique course IDs", () => {
    const ids = coursesData.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("resolves valid course materials with non-empty lessons for every course", () => {
    for (const course of coursesData) {
      const material = getCourseMaterialById(course.id);
      const lessonCount = material.modules.reduce(
        (sum, m) => sum + m.lessons.length,
        0,
      );
      expect(lessonCount).toBeGreaterThan(0);
    }
  });

  it("has valid quiz definitions with answers inside options bounds", () => {
    expect(quizzesData.length).toBeGreaterThanOrEqual(30);
    for (const quiz of quizzesData) {
      expect(quiz.questions.length).toBeGreaterThan(0);
      for (const q of quiz.questions) {
        expect(q.options.length).toBe(4);
        expect(q.correctAnswer).toBeGreaterThanOrEqual(0);
        expect(q.correctAnswer).toBeLessThan(q.options.length);
      }
    }
  });
});
