import { create } from "zustand"
import { persist } from "zustand/middleware"
import {
  authenticateUser,
  getTasks,
  getUsers,
  seedDatabase,
  deleteUser as apiDeleteUser,
  updateUserRole as apiUpdateUserRole,
  type ApiTask,
  type ApiUser,
} from "./api-client"

interface TaskStore {
  tasks: ApiTask[]
  user: ApiUser | null
  teamMembers: ApiUser[]
  allUsers: ApiUser[]
  isLoading: boolean
  error: string | null
  isAuthenticated: boolean
  isAdmin: boolean

  authenticateWithName: (firstName: string, lastName: string, tgChatId?: number) => Promise<void>
  fetchData: (userId: number) => Promise<void>
  addTask: (task: ApiTask) => void
  updateTaskStatus: (taskId: number, status: string) => void
  updateTask: (taskId: number, updates: Partial<ApiTask>) => void
  deleteTask: (taskId: number) => void
  deleteUser: (userId: number) => void
  updateUserRole: (userId: number, role: string) => void
  logout: () => void
  initializeFromStorage: () => Promise<void>
  forceRefreshData: () => Promise<void>
  clearAllData: () => void
}

// Имя и фамилия главного администратора
const ADMIN_NAME = "Behzod Ortiqov"

export const useTaskStore = create<TaskStore>()(
  persist(
    (set, get) => ({
      tasks: [],
      user: null,
      teamMembers: [],
      allUsers: [],
      isLoading: false,
      error: null,
      isAuthenticated: false,
      isAdmin: false,

      initializeFromStorage: async () => {
        const state = get()
        if (state.user && state.isAuthenticated) {
          try {
            // Проверяем, существует ли пользователь в базе данных
            const usersData = await getUsers()
            const userExists = usersData.some(u => u.id === state.user!.id)

            if (!userExists) {
              console.log("User no longer exists in database, clearing storage")
              get().clearAllData()
              return
            }

            await get().fetchData(state.user.id)
          } catch (error) {
            console.error("Failed to fetch data on initialization:", error)
            // В случае ошибки также очищаем данные
            get().clearAllData()
          }
        }
      },

      authenticateWithName: async (firstName: string, lastName: string, tgChatId?: number) => {
        set({ isLoading: true, error: null })
        try {
          // Создаем полное имя пользователя
          const fullName = `${firstName} ${lastName}`
          // Создаем telegram_id на основе имени и фамилии без временной метки
          const telegramId = `user_${firstName.toLowerCase()}_${lastName.toLowerCase()}`
          const username = fullName

          // Проверяем, является ли пользователь главным администратором
          const isMainAdmin = fullName === ADMIN_NAME

          const telegramData = {
            telegram_id: telegramId,
            username: username,
            first_name: firstName,
            last_name: lastName,
            role: isMainAdmin ? "admin" : "participant",
            tg_chat_id: tgChatId ?? null,
          }

          // Пытаемся аутентифицировать пользователя
          const authenticatedUser = await authenticateUser(telegramData)

          // Пытаемся заполнить базу данных тестовыми данными (только если база пустая)
          try {
            await seedDatabase()
          } catch (seedError) {
            console.log("Database already seeded or seeding failed:", seedError)
          }

          // Загружаем данные
          await get().fetchData(authenticatedUser.id)

          set({
            user: authenticatedUser,
            isAuthenticated: true,
            isAdmin: authenticatedUser.role === "admin",
            isLoading: false,
          })
        } catch (error) {
          console.error("Authentication error:", error)
          set({
            error: "Ошибка авторизации",
            isLoading: false,
          })
          throw error
        }
      },

      fetchData: async (userId: number) => {
        set({ isLoading: true, error: null })
        try {
          // Загружаем данные параллельно
          const [tasksData, usersData] = await Promise.all([getTasks(), getUsers()])

          // Фильтруем уникальных пользователей
          const uniqueUsers = usersData.filter(
            (user, index, self) => index === self.findIndex((u) => u.username === user.username),
          )

          set({
            tasks: tasksData,
            teamMembers: uniqueUsers.filter((user) => user.id !== userId),
            allUsers: uniqueUsers,
            isLoading: false,
          })
        } catch (error) {
          console.error("Error fetching data:", error)
          set({ error: "Не удалось загрузить данные", isLoading: false })
        }
      },

      addTask: (task) =>
        set((state) => {
          // Проверяем, существует ли уже задача с таким ID
          const existingTask = state.tasks.find((t) => t.id === task.id)
          if (existingTask) {
            console.warn(`Task with ID ${task.id} already exists, skipping duplicate`)
            return state // Возвращаем текущее состояние без изменений
          }
          return {
            tasks: [task, ...state.tasks],
          }
        }),

      updateTaskStatus: (taskId, status) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? { ...task, status, updated_at: new Date().toISOString() } : task,
          ),
        })),

      updateTask: (taskId, updates) =>
        set((state) => ({
          tasks: state.tasks.map((task) =>
            task.id === taskId ? { ...task, ...updates, updated_at: new Date().toISOString() } : task,
          ),
        })),

      deleteTask: (taskId) =>
        set((state) => ({
          tasks: state.tasks.filter((task) => task.id !== taskId),
        })),

      deleteUser: async (userId) => {
        try {
          await apiDeleteUser(userId)
          set((state) => ({
            allUsers: state.allUsers.filter((user) => user.id !== userId),
            teamMembers: state.teamMembers.filter((user) => user.id !== userId),
            tasks: state.tasks.filter((task) => task.assignee_id !== userId && task.creator_id !== userId),
          }))
        } catch (error) {
          console.error("Failed to delete user:", error)
          throw error
        }
      },

      updateUserRole: async (userId, role) => {
        try {
          await apiUpdateUserRole(userId, role)
          set((state) => {
            // Обновляем пользователей в списках
            const updatedAllUsers = state.allUsers.map((user) =>
              user.id === userId ? { ...user, role } : user
            )
            const updatedTeamMembers = state.teamMembers.map((user) =>
              user.id === userId ? { ...user, role } : user
            )

            // Если обновляется текущий пользователь, обновляем также его роль и флаг isAdmin
            let updatedUser = state.user
            let isAdmin = state.isAdmin

            if (state.user && state.user.id === userId) {
              updatedUser = { ...state.user, role }
              isAdmin = role === "admin"
            }

            return {
              allUsers: updatedAllUsers,
              teamMembers: updatedTeamMembers,
              user: updatedUser,
              isAdmin,
            }
          })
        } catch (error) {
          console.error("Failed to update user role:", error)
          throw error
        }
      },

      logout: () => {
        get().clearAllData()
      },

      clearAllData: () => {
        // Полная очистка localStorage
        if (typeof window !== "undefined") {
          localStorage.clear()
        }

        set({
          user: null,
          tasks: [],
          teamMembers: [],
          allUsers: [],
          isAuthenticated: false,
          isAdmin: false,
          error: null,
        })
      },

      forceRefreshData: async () => {
        const state = get()
        if (state.user) {
          set({ isLoading: true })
          try {
            const [tasksData, usersData] = await Promise.all([getTasks(), getUsers()])

            // Фильтруем уникальных пользователей
            const uniqueUsers = usersData.filter(
              (user, index, self) => index === self.findIndex((u) => u.username === user.username),
            )

            set({
              tasks: tasksData,
              teamMembers: uniqueUsers.filter((user) => user.id !== state.user!.id),
              allUsers: uniqueUsers,
              isLoading: false,
            })
          } catch (error) {
            console.error("Error refreshing data:", error)
            set({ error: "Не удалось обновить данные", isLoading: false })
          }
        }
      },
    }),
    {
      name: "sprint-tracker-storage",
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
        isAdmin: state.isAdmin,
      }),
    },
  ),
)

// Слушаем событие полного сброса из других вкладок
if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key === "complete-reset-trigger") {
      localStorage.clear()
      window.location.href = "/"
    }
  })
}
