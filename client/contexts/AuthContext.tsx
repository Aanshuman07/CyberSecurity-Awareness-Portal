import React, { createContext, useContext, useState, useEffect } from "react";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  updateProfile,
  sendPasswordResetEmail,
} from "firebase/auth";
import {
  auth,
  googleProvider,
  isFirebaseConfigured,
  getFriendlyFirebaseErrorMessage,
} from "@/lib/firebase";

export interface User {
  id: string;
  email: string;
  name: string;
  role: "user" | "admin";
  enrolledCourses: string[];
  firebaseUid?: string;
  avatarUrl?: string;
}

interface DemoStoredAccount {
  id: string;
  email: string;
  name: string;
  password: string;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  signupWithEmail: (
    email: string,
    password: string,
    name: string,
  ) => Promise<void>;
  signupWithGoogle: () => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  isLoading: boolean;
  enrollInCourse: (courseId: string) => void;
  isEnrolledInCourse: (courseId: string) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_ACCOUNTS_KEY = "demoEmailAccounts";

function getDemoAccounts(): Record<string, DemoStoredAccount> {
  try {
    return JSON.parse(localStorage.getItem(DEMO_ACCOUNTS_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveDemoAccounts(accounts: Record<string, DemoStoredAccount>): void {
  localStorage.setItem(DEMO_ACCOUNTS_KEY, JSON.stringify(accounts));
}

function getStoredEnrolledCourses(
  storageId: string,
  defaults: string[] = [],
): string[] {
  try {
    const raw = localStorage.getItem(`enrolledCourses_${storageId}`);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : defaults;
  } catch {
    return defaults;
  }
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isFirebaseConfigured()) {
      const savedUser = localStorage.getItem("user");
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          localStorage.removeItem("user");
        }
      }
      setIsLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      if (firebaseUser) {
        const localEnrolled = getStoredEnrolledCourses(firebaseUser.uid);
        const userData: User = {
          id: firebaseUser.uid,
          firebaseUid: firebaseUser.uid,
          email: firebaseUser.email || "",
          name:
            firebaseUser.displayName ||
            firebaseUser.email?.split("@")[0] ||
            "SecOps Defender",
          role: "user",
          enrolledCourses: localEnrolled,
          avatarUrl: firebaseUser.photoURL || undefined,
        };
        setUser(userData);
        localStorage.setItem("user", JSON.stringify(userData));
      } else {
        const savedUser = localStorage.getItem("user");
        if (savedUser) {
          try {
            const userData: User = JSON.parse(savedUser);
            if (
              userData.id === "demo" ||
              userData.id === "admin" ||
              userData.id === "google-demo-user"
            ) {
              setUser(userData);
            } else {
              setUser(null);
              localStorage.removeItem("user");
            }
          } catch {
            setUser(null);
            localStorage.removeItem("user");
          }
        } else {
          setUser(null);
        }
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (
    username: string,
    password: string,
  ): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (username === "user" && password === "user") {
        const demoUser: User = {
          id: "demo",
          email: "user@cybersafe.com",
          name: "SecOps Analyst",
          role: "user",
          enrolledCourses: getStoredEnrolledCourses("demo", [
            "cybersec-fundamentals",
            "course-13",
          ]),
        };
        setUser(demoUser);
        localStorage.setItem("user", JSON.stringify(demoUser));
        return true;
      }

      if (username === "admin" && password === "admin") {
        const adminUser: User = {
          id: "admin",
          email: "admin@cybersafe.com",
          name: "Security Director",
          role: "admin",
          enrolledCourses: getStoredEnrolledCourses("admin", [
            "cybersec-fundamentals",
            "network-security",
            "course-13",
          ]),
        };
        setUser(adminUser);
        localStorage.setItem("user", JSON.stringify(adminUser));
        return true;
      }

      return false;
    } catch (error) {
      console.error("Login error:", error);
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const loginWithEmail = async (email: string, password: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!isFirebaseConfigured()) {
      const accounts = getDemoAccounts();
      const existing = accounts[normalizedEmail];

      if (existing && existing.password !== password) {
        throw new Error("Incorrect email or password. Please verify your credentials.");
      }

      const id = existing
        ? existing.id
        : `email-${normalizedEmail.replace(/[^a-z0-9]/g, "_")}`;
      const name = existing
        ? existing.name
        : normalizedEmail.split("@")[0] || "SecOps Defender";

      if (!existing) {
        accounts[normalizedEmail] = {
          id,
          email: normalizedEmail,
          name,
          password,
        };
        saveDemoAccounts(accounts);
      }

      const demoEmailUser: User = {
        id,
        email: normalizedEmail,
        name,
        role: "user",
        enrolledCourses: getStoredEnrolledCourses(id, ["cybersec-fundamentals"]),
      };
      setUser(demoEmailUser);
      localStorage.setItem("user", JSON.stringify(demoEmailUser));
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, normalizedEmail, password);
    } catch (error: unknown) {
      throw new Error(getFriendlyFirebaseErrorMessage(error));
    }
  };

  const signupWithEmail = async (
    email: string,
    password: string,
    name: string,
  ) => {
    const normalizedEmail = email.trim().toLowerCase();
    const displayName = name.trim() || normalizedEmail.split("@")[0];

    if (!isFirebaseConfigured()) {
      const accounts = getDemoAccounts();
      if (accounts[normalizedEmail]) {
        throw new Error(
          "An account with this email address already exists. Please sign in instead.",
        );
      }
      const id = `email-${normalizedEmail.replace(/[^a-z0-9]/g, "_")}`;
      accounts[normalizedEmail] = {
        id,
        email: normalizedEmail,
        name: displayName,
        password,
      };
      saveDemoAccounts(accounts);

      const demoEmailUser: User = {
        id,
        email: normalizedEmail,
        name: displayName,
        role: "user",
        enrolledCourses: [],
      };
      setUser(demoEmailUser);
      localStorage.setItem("user", JSON.stringify(demoEmailUser));
      return;
    }

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        normalizedEmail,
        password,
      );
      if (userCredential.user) {
        await updateProfile(userCredential.user, { displayName });
        const userData: User = {
          id: userCredential.user.uid,
          firebaseUid: userCredential.user.uid,
          email: userCredential.user.email || normalizedEmail,
          name: displayName,
          role: "user",
          enrolledCourses: getStoredEnrolledCourses(userCredential.user.uid),
          avatarUrl: userCredential.user.photoURL || undefined,
        };
        setUser(userData);
        localStorage.setItem("user", JSON.stringify(userData));
      }
    } catch (error: unknown) {
      throw new Error(getFriendlyFirebaseErrorMessage(error));
    }
  };

  const loginWithGoogle = async () => {
    if (!isFirebaseConfigured()) {
      const googleUser: User = {
        id: "google-demo-user",
        firebaseUid: "google-demo-uid-7890",
        email: "alex.defender@gmail.com",
        name: "Alex Morgan",
        role: "user",
        enrolledCourses: getStoredEnrolledCourses("google-demo-uid-7890", [
          "cybersec-fundamentals",
          "course-13",
        ]),
      };
      setUser(googleUser);
      localStorage.setItem("user", JSON.stringify(googleUser));
      return;
    }

    try {
      const result = await signInWithPopup(auth, googleProvider);
      if (result.user) {
        const localEnrolled = getStoredEnrolledCourses(result.user.uid);
        const userData: User = {
          id: result.user.uid,
          firebaseUid: result.user.uid,
          email: result.user.email || "",
          name:
            result.user.displayName ||
            result.user.email?.split("@")[0] ||
            "SecOps Defender",
          role: "user",
          enrolledCourses: localEnrolled,
          avatarUrl: result.user.photoURL || undefined,
        };
        setUser(userData);
        localStorage.setItem("user", JSON.stringify(userData));
      }
    } catch (error: unknown) {
      console.error("Firebase Google Sign-In error:", error);
      throw new Error(getFriendlyFirebaseErrorMessage(error));
    }
  };

  const signupWithGoogle = async () => {
    await loginWithGoogle();
  };

  const resetPassword = async (email: string) => {
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail) {
      throw new Error("Please enter a valid email address.");
    }

    if (!isFirebaseConfigured()) {
      // Clear local demo password if account exists so user can re-authenticate in demo mode
      const accounts = getDemoAccounts();
      if (accounts[normalizedEmail]) {
        delete accounts[normalizedEmail];
        saveDemoAccounts(accounts);
      }
      return;
    }

    try {
      await sendPasswordResetEmail(auth, normalizedEmail);
    } catch (error: unknown) {
      throw new Error(getFriendlyFirebaseErrorMessage(error));
    }
  };

  const logout = async () => {
    try {
      if (isFirebaseConfigured() && auth.currentUser) {
        await signOut(auth);
      }
    } catch (error) {
      console.warn("Logout warning:", error);
    } finally {
      setUser(null);
      localStorage.removeItem("user");
    }
  };

  const enrollInCourse = (courseId: string) => {
    if (!user) return;
    if (!user.enrolledCourses.includes(courseId)) {
      const updatedUser: User = {
        ...user,
        enrolledCourses: [...user.enrolledCourses, courseId],
      };
      setUser(updatedUser);
      localStorage.setItem("user", JSON.stringify(updatedUser));

      const storageId = user.firebaseUid || user.id;
      localStorage.setItem(
        `enrolledCourses_${storageId}`,
        JSON.stringify(updatedUser.enrolledCourses),
      );
    }
  };

  const isEnrolledInCourse = (courseId: string): boolean => {
    return user?.enrolledCourses?.includes(courseId) || false;
  };

  const value = {
    user,
    login,
    loginWithEmail,
    signupWithEmail,
    signupWithGoogle,
    loginWithGoogle,
    resetPassword,
    logout,
    isLoading,
    enrollInCourse,
    isEnrolledInCourse,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
