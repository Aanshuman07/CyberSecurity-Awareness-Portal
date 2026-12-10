import { useState, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { useAuth } from "@/contexts/AuthContext";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  BookOpen,
  CheckCircle,
  PlayCircle,
  FileText,
  ArrowLeft,
  Lock,
  Clock,
  Target,
  AlertTriangle,
  Eye,
  Zap,
  Activity,
  Award,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { getCourseById } from "@/lib/coursesData";
import { threatsData } from "@/lib/threatsData";
import { getCourseMaterialById } from "@/lib/courseMaterialsRegistry";
import {
  getCompletedLessons,
  setCompletedLessons as persistCompletedLessons,
} from "@/lib/progressStorage";
import { CertificateGenerator } from "@/components/certificate/CertificateGenerator";

export default function CourseEnrolled() {
  const { courseId } = useParams<{ courseId: string }>();
  const course = courseId ? getCourseById(courseId) : null;
  const { user, enrollInCourse, isEnrolledInCourse } = useAuth();
  const userId = user?.firebaseUid || user?.id || "";

  const courseMaterialData = getCourseMaterialById(courseId || "");
  const firstLessonId =
    courseMaterialData.modules[0]?.lessons[0]?.id || "lesson-1-1";

  const [completedLessons, setCompletedLessons] = useState<string[]>(() =>
    courseId && userId ? getCompletedLessons(userId, courseId) : [],
  );
  const [expandedLessons, setExpandedLessons] = useState<string[]>([
    firstLessonId,
  ]);
  const [activeTab, setActiveTab] = useState("content");

  useEffect(() => {
    if (courseId && userId) {
      setCompletedLessons(getCompletedLessons(userId, courseId));
    }
  }, [courseId, userId]);

  useEffect(() => {
    if (courseId && course && !isEnrolledInCourse(courseId)) {
      enrollInCourse(courseId);
    }
  }, [courseId, course, isEnrolledInCourse, enrollInCourse]);

  if (!course) {
    return (
      <div className="min-h-screen bg-background flex flex-col">
        <Header />
        <main className="container px-4 py-16 text-center flex-1">
          <h1 className="text-2xl font-bold mb-4">Course Not Found</h1>
          <p className="text-muted-foreground mb-4">
            The course you're looking for doesn't exist.
          </p>
          <Button asChild>
            <Link to="/learning">Back to Learning Center</Link>
          </Button>
        </main>
        <Footer />
      </div>
    );
  }

  const relatedThreats = threatsData
    .filter(
      (threat) =>
        threat.category.toLowerCase().includes(course.category.toLowerCase()) ||
        course.category
          .toLowerCase()
          .includes(threat.category.toLowerCase().split(" ")[0]),
    )
    .slice(0, 5);

  const toggleLessonExpanded = (lessonId: string) => {
    setExpandedLessons((prev) =>
      prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId],
    );
  };

  const toggleLessonCompletion = (
    lessonId: string,
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.stopPropagation();
    setCompletedLessons((prev) => {
      const updated = prev.includes(lessonId)
        ? prev.filter((id) => id !== lessonId)
        : [...prev, lessonId];
      if (courseId && userId) {
        persistCompletedLessons(userId, courseId, updated);
      }
      return updated;
    });
  };

  const totalLessons = courseMaterialData.modules.reduce(
    (total, module) => total + module.lessons.length,
    0,
  );
  const completedCount = completedLessons.length;
  const progressPercentage =
    totalLessons > 0
      ? Math.min(100, (completedCount / totalLessons) * 100)
      : 0;

  const getLessonIcon = (type: string) => {
    switch (type) {
      case "video":
        return PlayCircle;
      case "reading":
        return BookOpen;
      case "hands-on":
      case "lab":
        return Target;
      case "interactive":
        return Activity;
      case "demonstration":
        return Eye;
      case "simulation":
        return Zap;
      case "case-study":
        return FileText;
      default:
        return BookOpen;
    }
  };

  const getLessonTypeColor = (type: string) => {
    switch (type) {
      case "video":
        return "bg-blue-500/10 text-blue-400 border-blue-500/30";
      case "reading":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/30";
      case "hands-on":
      case "lab":
        return "bg-orange-500/10 text-orange-400 border-orange-500/30";
      case "interactive":
        return "bg-purple-500/10 text-purple-400 border-purple-500/30";
      case "demonstration":
        return "bg-indigo-500/10 text-indigo-400 border-indigo-500/30";
      case "simulation":
        return "bg-rose-500/10 text-rose-400 border-rose-500/30";
      case "case-study":
        return "bg-amber-500/10 text-amber-400 border-amber-500/30";
      default:
        return "bg-muted text-muted-foreground border-border";
    }
  };

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Header />
      <main className="container px-4 py-8 flex-1">
        {/* Breadcrumb */}
        <div className="flex items-center space-x-2 text-sm text-muted-foreground mb-6">
          <Link to="/learning" className="hover:text-foreground">
            Learning Center
          </Link>
          <span>/</span>
          <Link to={`/learning/${courseId}`} className="hover:text-foreground">
            {course.title}
          </Link>
          <span>/</span>
          <span className="text-foreground">Course Material</span>
        </div>

        {/* Back Button */}
        <Button variant="outline" size="sm" className="mb-6" asChild>
          <Link to={`/learning/${courseId}`}>
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Course Overview
          </Link>
        </Button>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-3">
            {/* Course Header */}
            <div className="mb-8">
              <div className="flex items-center space-x-3 mb-4">
                <div className="flex items-center justify-center w-12 h-12 rounded-lg bg-primary/10">
                  <BookOpen className="h-6 w-6 text-primary" />
                </div>
                <div>
                  <Badge variant="secondary" className="mb-2">
                    Enrolled
                  </Badge>
                  <Badge variant="outline" className="ml-2">
                    {course.category}
                  </Badge>
                </div>
              </div>

              <h1 className="text-3xl md:text-4xl font-bold mb-4">
                {course.title}
              </h1>

              {/* Progress */}
              <div className="space-y-2 mb-6">
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">Course Progress</span>
                  <span className="font-bold">
                    {completedCount}/{totalLessons} lessons completed
                  </span>
                </div>
                <div className="w-full bg-muted rounded-full h-3">
                  <div
                    className="bg-primary h-3 rounded-full transition-all duration-500"
                    style={{ width: `${progressPercentage}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  {progressPercentage.toFixed(0)}% complete
                </p>
              </div>
            </div>

            {/* Course Material Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={setActiveTab}
              className="space-y-6"
            >
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="content">Course Content</TabsTrigger>
                <TabsTrigger value="threats">Threat Examples</TabsTrigger>
                <TabsTrigger value="certificate">Certificate</TabsTrigger>
              </TabsList>

              {/* Course Content Tab */}
              <TabsContent value="content" className="space-y-6">
                {courseMaterialData.modules.map((module, moduleIndex) => (
                  <Card key={module.id}>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary/20 text-primary font-bold mr-3">
                          {moduleIndex + 1}
                        </div>
                        {module.title}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {module.lessons.map((lesson) => {
                        const LessonIcon = getLessonIcon(lesson.type);
                        const isCompleted = completedLessons.includes(
                          lesson.id,
                        );
                        const isExpanded = expandedLessons.includes(lesson.id);

                        return (
                          <div
                            key={lesson.id}
                            className={`p-4 rounded-lg border-2 transition-all ${
                              isCompleted
                                ? "border-emerald-500/40 bg-emerald-500/5"
                                : "border-border hover:border-primary/50"
                            }`}
                          >
                            <div
                              className="flex items-start justify-between gap-3 cursor-pointer"
                              onClick={() => toggleLessonExpanded(lesson.id)}
                            >
                              <div className="flex items-center space-x-3">
                                <div
                                  className={`flex items-center justify-center w-10 h-10 rounded-lg border shrink-0 ${getLessonTypeColor(lesson.type)}`}
                                >
                                  <LessonIcon className="h-5 w-5" />
                                </div>
                                <div>
                                  <h4 className="font-semibold">
                                    {lesson.title}
                                  </h4>
                                  <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                                    <Clock className="h-3 w-3" />
                                    <span>{lesson.duration}</span>
                                    <Badge variant="outline" className="ml-2">
                                      {lesson.type}
                                    </Badge>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <Button
                                  type="button"
                                  size="sm"
                                  variant={isCompleted ? "default" : "outline"}
                                  onClick={(e) =>
                                    toggleLessonCompletion(lesson.id, e)
                                  }
                                  className="h-8 text-xs"
                                >
                                  <CheckCircle className="h-3.5 w-3.5 mr-1.5" />
                                  {isCompleted ? "Completed" : "Mark Complete"}
                                </Button>
                                {isExpanded ? (
                                  <ChevronUp className="h-4 w-4 text-muted-foreground" />
                                ) : (
                                  <ChevronDown className="h-4 w-4 text-muted-foreground" />
                                )}
                              </div>
                            </div>

                            <div className="text-sm text-muted-foreground mt-3">
                              <p className="mb-2">{lesson.content}</p>

                              {isExpanded && (
                                <div className="mt-4 p-4 bg-muted/30 rounded-lg border border-border/60">
                                  <h5 className="font-semibold text-foreground mb-3">
                                    Detailed Course Material
                                  </h5>
                                  <div className="prose prose-sm max-w-none">
                                    <div className="whitespace-pre-line text-xs leading-relaxed text-foreground/90">
                                      {lesson.detailedContent}
                                    </div>
                                  </div>

                                  {lesson.keyPoints &&
                                    lesson.keyPoints.length > 0 && (
                                      <div className="mt-4">
                                        <h6 className="font-medium text-foreground mb-2">
                                          Key Learning Points:
                                        </h6>
                                        <ul className="list-disc list-inside space-y-1 text-xs">
                                          {lesson.keyPoints.map(
                                            (point, index) => (
                                              <li key={index}>{point}</li>
                                            ),
                                          )}
                                        </ul>
                                      </div>
                                    )}

                                  {lesson.practicalExamples &&
                                    lesson.practicalExamples.length > 0 && (
                                      <div className="mt-4">
                                        <h6 className="font-medium text-foreground mb-2">
                                          Practical Examples:
                                        </h6>
                                        <ul className="list-disc list-inside space-y-1 text-xs">
                                          {lesson.practicalExamples.map(
                                            (example, index) => (
                                              <li key={index}>{example}</li>
                                            ),
                                          )}
                                        </ul>
                                      </div>
                                    )}

                                  {lesson.resources &&
                                    lesson.resources.length > 0 && (
                                      <div className="mt-4">
                                        <h6 className="font-medium text-foreground mb-2">
                                          Additional Resources:
                                        </h6>
                                        <ul className="list-disc list-inside space-y-1 text-xs">
                                          {lesson.resources.map(
                                            (resource, index) => (
                                              <li key={index}>{resource}</li>
                                            ),
                                          )}
                                        </ul>
                                      </div>
                                    )}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </CardContent>
                  </Card>
                ))}
              </TabsContent>

              {/* Threat Examples Tab */}
              <TabsContent value="threats" className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <AlertTriangle className="h-5 w-5 mr-2 text-amber-400" />
                      Course-Specific Threat Examples
                    </CardTitle>
                    <CardDescription>
                      Real-world threats and case studies covered in{" "}
                      {course.title}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {relatedThreats.length > 0 ? (
                      relatedThreats.map((threat) => (
                        <div
                          key={threat.id}
                          className="p-4 border rounded-lg hover:bg-muted/30 transition-colors"
                        >
                          <div className="flex items-start justify-between mb-2">
                            <div>
                              <h4 className="font-semibold">{threat.name}</h4>
                              <Badge
                                variant={
                                  threat.severity === "Critical" ||
                                  threat.severity === "High"
                                    ? "destructive"
                                    : "secondary"
                                }
                                className="mt-1"
                              >
                                {threat.severity} Severity
                              </Badge>
                            </div>
                            <div className="text-right">
                              <div className="text-sm font-medium">
                                Risk Level
                              </div>
                              <div className="text-sm font-bold">
                                {threat.riskLevel}%
                              </div>
                            </div>
                          </div>
                          <p className="text-sm text-muted-foreground mb-3">
                            {threat.description.substring(0, 200)}...
                          </p>
                          <div className="flex justify-between items-center">
                            <div className="flex flex-wrap gap-1">
                              {threat.affectedSectors
                                .slice(0, 2)
                                .map((sector) => (
                                  <Badge key={sector} variant="secondary">
                                    {sector}
                                  </Badge>
                                ))}
                            </div>
                            <Button variant="outline" size="sm" asChild>
                              <Link to={`/threats/${threat.id}`}>
                                Learn More
                              </Link>
                            </Button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <p className="text-muted-foreground">
                        No specific threats found for this course category.
                        Browse all threats to learn about general cybersecurity
                        threats.
                      </p>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Certificate Tab */}
              <TabsContent value="certificate" className="space-y-6">
                {progressPercentage >= 100 ? (
                  <CertificateGenerator
                    courseTitle={course.title}
                    courseId={courseId || ""}
                    completionDate={new Date()}
                  />
                ) : (
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Lock className="h-5 w-5 mr-2 text-muted-foreground" />
                        Certificate Locked
                      </CardTitle>
                      <CardDescription>
                        Complete all course lessons to unlock your certificate
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="text-center py-8">
                      <div className="space-y-4">
                        <div className="mx-auto w-24 h-24 rounded-full bg-muted flex items-center justify-center">
                          <Award className="h-12 w-12 text-muted-foreground" />
                        </div>
                        <div>
                          <h3 className="font-semibold mb-2">
                            {Math.round(progressPercentage)}% Complete
                          </h3>
                          <p className="text-muted-foreground mb-4">
                            Complete {Math.max(0, totalLessons - completedCount)}{" "}
                            more lessons to earn your certificate
                          </p>
                          <div className="w-full bg-muted rounded-full h-3 mb-4">
                            <div
                              className="bg-primary h-3 rounded-full transition-all duration-500"
                              style={{ width: `${progressPercentage}%` }}
                            />
                          </div>
                          <Button
                            variant="outline"
                            onClick={() => setActiveTab("content")}
                          >
                            Continue Learning
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Your Progress</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center">
                  <div className="text-3xl font-bold text-primary mb-1">
                    {progressPercentage.toFixed(0)}%
                  </div>
                  <div className="text-sm text-muted-foreground">Complete</div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Lessons Completed</span>
                    <span>
                      {completedCount}/{totalLessons}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span>Estimated Time Left</span>
                    <span>
                      {Math.max(0, (totalLessons - completedCount) * 25)} min
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Certificate</CardTitle>
              </CardHeader>
              <CardContent>
                {progressPercentage >= 100 ? (
                  <div className="text-center space-y-3">
                    <Award className="h-12 w-12 text-primary mx-auto" />
                    <div>
                      <h4 className="font-semibold">Congratulations!</h4>
                      <p className="text-sm text-muted-foreground">
                        You've completed the course
                      </p>
                    </div>
                    <Button
                      size="sm"
                      className="w-full"
                      onClick={() => setActiveTab("certificate")}
                    >
                      View & Download Certificate
                    </Button>
                  </div>
                ) : (
                  <div className="text-center space-y-3">
                    <Lock className="h-12 w-12 text-muted-foreground mx-auto" />
                    <div>
                      <h4 className="font-semibold">Complete Course</h4>
                      <p className="text-sm text-muted-foreground">
                        Finish all lessons to earn your certificate
                      </p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
