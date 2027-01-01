import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { UserProfile, TopicProgress, KnowledgeLevel } from './types';

interface UserState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  allUsers: (UserProfile & { password?: string, isEmailVerified?: boolean })[];
  verificationCodes: Record<string, { code: string; expires: number }>;
  syncGoogleUser: (userInfo: any) => void;
  registerWithEmail: (email: string, password: string, firstName: string, lastName?: string) => { success: boolean; message: string };
  sendVerificationCode: (email: string) => { success: boolean; message: string };
  verifyEmailCode: (email: string, code: string) => { success: boolean; message: string };
  loginWithEmail: (email: string, password: string) => { success: boolean; message: string };
  logout: () => void;
  addXp: (amount: number) => void;
  updateTopicProgress: (topic: string, level: KnowledgeLevel, score: number, mastered: boolean) => void;
  updateProfile: (updates: Partial<UserProfile>) => void;
  clearAllUsers: () => void;
}


export const useUserStore = create<UserState>()(
  persist(
    (set, get) => ({
      user: null,
      isAuthenticated: false,
      allUsers: [],
      verificationCodes: {},

      syncGoogleUser: (userInfo) => {
        set((state) => {
          const email = userInfo.email.toLowerCase();
          const existingUserIndex = state.allUsers.findIndex(u => u.email.toLowerCase() === email);

          const firstName = userInfo.given_name || userInfo.name || 'User';
          const lastName = userInfo.family_name || '';
          const picture = userInfo.picture;

          let updatedAllUsers = [...state.allUsers];
          let updatedUser;

          if (existingUserIndex >= 0) {
            // Update existing user
            updatedUser = {
              ...state.allUsers[existingUserIndex],
              firstName,
              lastName,
              picture,
              isEmailVerified: true
            };
            updatedAllUsers[existingUserIndex] = updatedUser;
          } else {
            // Create new user
            updatedUser = {
              id: userInfo.sub || Date.now().toString(),
              firstName,
              lastName,
              email: userInfo.email,
              picture,
              xp: 0,
              streak: 0,
              currentLevel: '5-sinf' as KnowledgeLevel,
              topicProgress: [],
              joinDate: new Date().toISOString(),
              isEmailVerified: true
            };
            updatedAllUsers.push(updatedUser);
          }

          return {
            allUsers: updatedAllUsers,
            user: updatedUser,
            isAuthenticated: true
          };
        });
      },

      registerWithEmail: (email, password, firstName, lastName) => {
        const state = get();
        const normalizedEmail = email.toLowerCase();

        if (state.allUsers.some(u => u.email.toLowerCase() === normalizedEmail)) {
          return { success: false, message: 'Bu email bilan foydalanuvchi allaqachon mavjud' };
        }

        const newUser = {
          id: Date.now().toString(),
          firstName,
          lastName: lastName || '',
          email: normalizedEmail,
          password, // In real app, hash this!
          xp: 0,
          streak: 0,
          currentLevel: '5-sinf' as KnowledgeLevel,
          topicProgress: [],
          joinDate: new Date().toISOString(),
          isEmailVerified: false
        };

        set((prev) => ({
          allUsers: [...prev.allUsers, newUser],
          user: newUser,
          isAuthenticated: true
        }));

        return { success: true, message: 'Ro\'yxatdan o\'tish muvaffaqiyatli' };
      },

      sendVerificationCode: (email) => {
        const normalizedEmail = email.toLowerCase();
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const expires = Date.now() + 10 * 60 * 1000; // 10 minutes

        set((prev) => ({
          verificationCodes: {
            ...prev.verificationCodes,
            [normalizedEmail]: { code, expires }
          }
        }));

        // Log to console for demo purposes - in real app send via email service
        console.log(`Verification code for ${normalizedEmail}: ${code}`);
        alert(`Tasdiqlash kodi: ${code} (Konsolda ko'rsatilgan)`);

        return { success: true, message: 'Tasdiqlash kodi yuborildi' };
      },

      verifyEmailCode: (email, code) => {
        const state = get();
        const normalizedEmail = email.toLowerCase();
        const stored = state.verificationCodes[normalizedEmail];

        if (!stored) {
          return { success: false, message: 'Kod topilmadi yoki muddati o\'tgan' };
        }

        if (Date.now() > stored.expires) {
          return { success: false, message: 'Kodning muddati o\'tgan' };
        }

        if (stored.code !== code) {
          return { success: false, message: 'Noto\'g\'ri kod' };
        }

        set((prev) => ({
          allUsers: prev.allUsers.map(u =>
            u.email.toLowerCase() === normalizedEmail
              ? { ...u, isEmailVerified: true }
              : u
          ),
          user: prev.user?.email.toLowerCase() === normalizedEmail
            ? { ...prev.user, isEmailVerified: true }
            : prev.user
        }));

        return { success: true, message: 'Email tasdiqlandi' };
      },

      loginWithEmail: (email, password) => {
        const state = get();
        const normalizedEmail = email.toLowerCase();
        const user = state.allUsers.find(u => u.email.toLowerCase() === normalizedEmail);

        if (!user) {
          return { success: false, message: 'Bunday email topilmadi' };
        }

        if (user.password !== password) { // In real app, compare hashes!
          return { success: false, message: 'Noto\'g\'ri parol' };
        }

        set(() => ({
          user,
          isAuthenticated: true
        }));

        return { success: true, message: 'Kirish muvaffaqiyatli' };
      },

      logout: () => set({ user: null, isAuthenticated: false }),

      clearAllUsers: () => set({ allUsers: [], user: null, isAuthenticated: false }),

      addXp: (amount) => set((state) => ({
        user: state.user ? { ...state.user, xp: state.user.xp + amount } : null,
        allUsers: state.user ? state.allUsers.map(u =>
          u.id === state.user!.id ? { ...u, xp: u.xp + amount } : u
        ) : state.allUsers
      })),

      updateTopicProgress: (topic, level, score, mastered) => set((state) => {
        if (!state.user) return state;

        const newProgress: TopicProgress = {
          topic,
          level,
          mastered,
          lastStudied: new Date().toISOString(),
          testScore: score,
          attempts: 1
        };

        const existingProgressIndex = state.user.topicProgress.findIndex(
          p => p.topic === topic && p.level === level
        );

        let updatedTopicProgress;
        if (existingProgressIndex >= 0) {
          updatedTopicProgress = [...state.user.topicProgress];
          const existing = updatedTopicProgress[existingProgressIndex];
          updatedTopicProgress[existingProgressIndex] = {
            ...existing,
            mastered: mastered || existing.mastered,
            lastStudied: new Date().toISOString(),
            testScore: Math.max(existing.testScore || 0, score),
            attempts: existing.attempts + 1
          };
        } else {
          updatedTopicProgress = [...state.user.topicProgress, newProgress];
        }

        const updatedUser = { ...state.user, topicProgress: updatedTopicProgress };

        return {
          user: updatedUser,
          allUsers: state.allUsers.map(u => u.id === state.user!.id ? { ...u, ...updatedUser } : u
          )
        };
      }),

      updateProfile: (updates) => set((state) => {
        if (!state.user) return state;

        const updatedUser = { ...state.user, ...updates };

        return {
          user: updatedUser,
          allUsers: state.allUsers.map(u => u.id === state.user!.id ? { ...u, ...updatedUser } : u
          )
        };
      })
    }),
    {
      name: 'user-storage',
    }
  )
);
