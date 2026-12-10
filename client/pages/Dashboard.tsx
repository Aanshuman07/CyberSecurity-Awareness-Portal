import { useMemo } from "react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/contexts/AuthContext";
import { coursesData, getCourseById } from "@/lib/coursesData";
import { getCourseMaterialById } from "@/lib/courseMaterialsRegistry";
import {
  getCourseProgressPercent,
  getQuizResults,
  getStudyStreak,
} from "@/lib/progressStorage";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  BarChart3,
  Shield,
  BookOpen,
  Award,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Flame,
} from "lucide-react";
import { Link } from "react-router-dom";

interface SecurityLevelInfo {
  level: string;
  levelNumber: number;
  variant: "default" | "secondary" | "destructive" | "outline";
  nextLevel: string;
  coursesNeeded: number;
  progressPercent: number;
}

const LEVEL_TIERS = [
  { level: "Newbie", levelNumber: 1, min: 0, max: 2, variant: "secondary" as const },
  { level: "Beginner", levelNumber: 2, min: 2, max: 5, variant: "outline" as const },
  { level: "Intermediate", levelNumber: 3, min: 5, max: 9, variant: "default" as const },
  { level: "Advanced", levelNumber: 4, min: 9, max: 14, variant: "default" as const },
  { level: "Expert", levelNumber: 5, min: 14, max: 18, variant: "destructive" as const },
  { level: "Master", levelNumber: 6, min: 18, max: Infinity, variant: "destructive" as const },
];

const getSecurityLevel = (completedCourses: number): SecurityLevelInfo => {
  const idx = LEVEL_TIERS.findIndex(
    (tier) => completedCourses >= tier.min && completedCourses < tier.max,
  );
  const current = LEVEL_TIERS[idx === -1 ? LEVEL_TIERS.length - 1 : idx];
  const next = LEVEL_TIERS[idx + 1];

  if (!next) {
    return {
      level: current.level,
      levelNumber: current.levelNumber,
      variant: current.variant,
      nextLevel: "Max Level",
      coursesNeeded: 0,
      progressPercent: 100,
    };
  }

  const span = current.max - current.min;
  const doneInTier = completedCourses - current.min;
  return {
    level: current.level,
    levelNumber: current.levelNumber,
    variant: current.variant,
    nextLevel: next.level,
    coursesNeeded: Math.max(0, current.max - completedCourses),
    progressPercent: Math.min(100, Math.round((doneInTier / span) * 100)),
  };
};

export default function Dashboard() {
  const { user } = useAuth();
  const userId = user?.firebaseUid || user?.id || "";

  const dashboardData = useMemo(() => {
    const enrolledIds = (user?.enrolledCourses || []).filter((id) =>
      Boolean(getCourseById(id)),
    );

    const enrolledDetails = enrolledIds.map((courseId) => {
      const course = getCourseById(courseId)!;
      const material = getCourseMaterialById(courseId);
      const totalLessons = material.modules.reduce(
        (sum, m) => sum + m.lessons.length,
        0,
      );
      const progress = getCourseProgressPercent(userId, courseId, totalLessons);
      return { course, progress };
    });

    const coursesCompleted = enrolledDetails.filter(
      (item) => item.progress >= 100,
    ).length;
    const quizResults = getQuizResults(userId);
    const averageScore =
      quizResults.length > 0
        ? Math.round(
            quizResults.reduce((sum, r) => sum + r.score, 0) /
              quizResults.length,
          )
        : 0;
    const studyStreak = getStudyStreak(userId);

    return {
      enrolledDetails,
      coursesCompleted,
      quizResults,
      averageScore,
      studyStreak,
    };
  }, [user?.enrolledCourses, userId]);

  const securityInfo = getSecurityLevel(dashboardData.coursesCompleted);

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="container px-4 py-10 flex-1">
        {/* Welcome Section */}
        <div className="mb-10 animate-fade-up">
          <div className="inline-flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            Security Overview
          </div>
          <h1 className="text-3xl font-bold tracking-tight mb-1 text-foreground">
            Welcome back, {user?.name || "Defender"}
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor your cybersecurity curriculum, quiz performance, and threat
            readiness
          </p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
          <Card className="border border-border/60 bg-card shadow-sm animate-fade-up delay-100">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Courses Completed
                  </p>
                  <p className="text-3xl font-bold tracking-tight text-foreground mt-1">
                    {dashboardData.coursesCompleted}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-muted/60 flex items-center justify-center text-muted-foreground">
                  <BookOpen className="h-5 w-5" />
                </div>
              </div>
              <Progress
                value={Math.min(
                  100,
                  Math.round(
                    (dashboardData.coursesCompleted / coursesData.length) * 100,
                  ),
                )}
                className="h-1.5"
              />
              <p className="text-xs text-muted-foreground mt-2">
                {dashboardData.enrolledDetails.length} enrolled of{" "}
                {coursesData.length} tracks
              </p>
            </CardContent>
          </Card>

          <Card className="border border-border/60 bg-card shadow-sm animate-fade-up delay-200">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Security Level
                  </p>
                  <p className="text-3xl font-bold tracking-tight text-foreground mt-1">
                    {securityInfo.level}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-muted/60 flex items-center justify-center text-muted-foreground">
                  <Shield className="h-5 w-5" />
                </div>
              </div>
              <div className="flex items-center justify-between mb-2">
                <Badge
                  variant={securityInfo.variant}
                  className="text-xs font-normal"
                >
                  Level {securityInfo.levelNumber}
                </Badge>
                {securityInfo.coursesNeeded > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {securityInfo.coursesNeeded} more to {securityInfo.nextLevel}
                  </p>
                )}
              </div>
              <Progress value={securityInfo.progressPercent} className="h-1.5" />
            </CardContent>
          </Card>

          <Card className="border border-border/60 bg-card shadow-sm animate-fade-up delay-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Quiz Average
                  </p>
                  <p className="text-3xl font-bold tracking-tight text-foreground mt-1">
                    {dashboardData.quizResults.length > 0
                      ? `${dashboardData.averageScore}%`
                      : "--"}
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-muted/60 flex items-center justify-center text-muted-foreground">
                  <Award className="h-5 w-5" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {dashboardData.quizResults.length} assessment
                {dashboardData.quizResults.length === 1 ? "" : "s"} completed
              </p>
            </CardContent>
          </Card>

          <Card className="border border-border/60 bg-card shadow-sm animate-fade-up delay-400">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="text-xs font-medium text-muted-foreground">
                    Active Streak
                  </p>
                  <p className="text-3xl font-bold tracking-tight text-foreground mt-1">
                    {dashboardData.studyStreak}d
                  </p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-muted/60 flex items-center justify-center text-muted-foreground">
                  <Flame className="h-5 w-5" />
                </div>
              </div>
              <p className="text-xs text-muted-foreground">
                {dashboardData.studyStreak > 0
                  ? "Consecutive active learning days"
                  : "Complete a lesson or quiz today"}
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Enrolled Courses */}
          <div className="lg:col-span-2 space-y-6 animate-fade-up delay-300">
            <Card className="border border-border/60 bg-card shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                  Enrolled Courses
                </CardTitle>
                <CardDescription className="text-xs">
                  Real-time lesson completion across your active tracks
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {dashboardData.enrolledDetails.length > 0 ? (
                    dashboardData.enrolledDetails.map(({ course, progress }) => {
                      const isCompleted = progress >= 100;
                      return (
                        <div
                          key={course.id}
                          className="flex flex-col sm:flex-row sm:items-center justify-between p-4 rounded-xl border border-border/50 bg-muted/20 hover:bg-muted/40 transition-colors gap-3"
                        >
                          <div className="space-y-1">
                            <p className="font-medium text-sm text-foreground">
                              {course.title}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {course.category} • {course.difficulty} •{" "}
                              {course.duration}
                            </p>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="w-24">
                              <Progress value={progress} className="h-1.5" />
                            </div>
                            <Badge
                              variant={isCompleted ? "default" : "outline"}
                              className="text-xs font-normal"
                            >
                              {isCompleted ? "Completed" : `${progress}%`}
                            </Badge>
                            <Button
                              size="sm"
                              variant="ghost"
                              asChild
                              className="h-8 px-2 text-xs"
                            >
                              <Link to={`/learning/${course.id}/enrolled`}>
                                Continue
                                <ArrowRight className="ml-1 h-3 w-3" />
                              </Link>
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="text-center py-12 border border-dashed border-border/60 rounded-xl">
                      <BookOpen className="h-8 w-8 mx-auto text-muted-foreground/60 mb-3" />
                      <p className="text-sm font-medium text-foreground">
                        No active enrollments
                      </p>
                      <p className="text-xs text-muted-foreground mb-4 mt-0.5">
                        Explore expert-curated security pathways to build
                        defense expertise.
                      </p>
                      <Button
                        asChild
                        size="sm"
                        className="rounded-full px-5 text-xs"
                      >
                        <Link to="/learning">Browse Courses</Link>
                      </Button>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar: Recent Quiz Results & Quick Actions */}
          <div className="space-y-6 animate-fade-up delay-400">
            <Card className="border border-border/60 bg-card shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                  Recent Quiz Scores
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {dashboardData.quizResults.length > 0 ? (
                  dashboardData.quizResults.slice(0, 4).map((attempt, idx) => (
                    <div
                      key={`${attempt.quizId}-${idx}`}
                      className="p-3 rounded-lg border border-border/60 bg-muted/20 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="font-medium text-xs text-foreground truncate">
                          {attempt.quizTitle}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {attempt.correctCount}/{attempt.totalQuestions}{" "}
                          correct
                        </p>
                      </div>
                      <Badge
                        variant={attempt.passed ? "default" : "secondary"}
                        className="text-xs shrink-0"
                      >
                        {attempt.score}%
                      </Badge>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-4 space-y-3">
                    <p className="text-xs text-muted-foreground">
                      No quiz attempts recorded yet.
                    </p>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8 text-xs"
                      asChild
                    >
                      <Link to="/quiz">Take an Assessment</Link>
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border border-border/60 bg-card shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base font-semibold">
                  Tools & Verification
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-between h-8 text-xs"
                  asChild
                >
                  <Link to="/labs">
                    <span>Interactive Security Labs</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="w-full justify-between h-8 text-xs"
                  asChild
                >
                  <Link to="/verify">
                    <span>Verify a Credential</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
