"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Plus, Calendar, Users, Target, TrendingUp, Loader2, Monitor } from "lucide-react"
import TaskBoard from "@/components/task-board"
import UserProfile from "@/components/user-profile"
import AdminMonitoring from "@/components/admin-monitoring"
import CreateTaskModal from "@/components/create-task-modal"
import AuthForm from "@/components/auth-form"
import { useTaskStore } from "@/lib/store"
import { useToast } from "@/components/ui/use-toast"

export default function SprintTracker() {
  const [activeTab, setActiveTab] = useState("dashboard")
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false)
  const [isInitialized, setIsInitialized] = useState(false)
  const [tgChatId, setTgChatId] = useState<number | null>(null)
  const { tasks, user, isAuthenticated, isLoading, isAdmin, authenticateWithName, initializeFromStorage } =
    useTaskStore()
  const { toast } = useToast()

  // Инициализация приложения
  useEffect(() => {
    async function initialize() {
      if (typeof window !== "undefined" && window.Telegram?.WebApp) {
        window.Telegram.WebApp.ready()
        window.Telegram.WebApp.expand()
        window.Telegram.WebApp.setHeaderColor("#667eea")
        window.Telegram.WebApp.setBackgroundColor("#667eea")

        // Извлекаем реальный Telegram user ID для отправки уведомлений
        const tgUser = window.Telegram.WebApp.initDataUnsafe?.user
        if (tgUser?.id) {
          setTgChatId(tgUser.id)
        }
      }

      await initializeFromStorage()
      setIsInitialized(true)
    }

    initialize()
  }, [initializeFromStorage])

  // Автоматическое обновление tg_chat_id если он изменился или отсутствует
  useEffect(() => {
    if (isAuthenticated && user && tgChatId && user.tg_chat_id !== tgChatId) {
      fetch("/api/users/update-tg", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id, tg_chat_id: tgChatId }),
      }).catch((err) => console.error("Auto-update TG ID failed:", err))
    }
  }, [isAuthenticated, user, tgChatId])

  const handleAuth = async (firstName: string, lastName: string) => {
    try {
      await authenticateWithName(firstName, lastName, tgChatId ?? undefined)
      toast({
        title: "Успешная авторизация",
        description: `Добро пожаловать, ${firstName} ${lastName}!`,
      })
    } catch (error) {
      // Ошибка уже обработана в store
    }
  }

  if (!isInitialized) {
    return (
      <div className="telegram-webapp min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-12 w-12 animate-spin text-white mx-auto mb-4" />
          <p className="text-lg font-medium text-white">Инициализация...</p>
        </div>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <AuthForm onAuth={handleAuth} isLoading={isLoading} />
  }

  // Статистика для текущего пользователя
  const myTasks = tasks.filter((task) => task.assignee_id === user?.id)
  const completedTasks = isAdmin
    ? tasks.filter((task) => task.status === "completed").length
    : myTasks.filter((task) => task.status === "completed").length
  const totalTasks = isAdmin ? tasks.length : myTasks.length
  const progressPercentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0

  const urgentTasks = myTasks.filter((task) => task.priority === "urgent" || task.priority === "high").slice(0, 3)

  return (
    <div className="telegram-webapp min-h-screen">
      <div className="container mx-auto p-4 max-w-md">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-white mb-2 drop-shadow-lg">Sprint Tracker</h1>
          <p className="text-white/90 text-lg">Привет, {user?.username}! 👋</p>
          {isAdmin && <Badge className="mt-2 bg-purple-600 text-white">Администратор</Badge>}
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList
            className={`grid w-full ${isAdmin ? "grid-cols-4" : "grid-cols-3"} mb-6 bg-white/20 backdrop-blur-sm`}
          >
            <TabsTrigger
              value="dashboard"
              className="text-xs text-white data-[state=active]:bg-white data-[state=active]:text-gray-900"
            >
              Главная
            </TabsTrigger>
            <TabsTrigger
              value="tasks"
              className="text-xs text-white data-[state=active]:bg-white data-[state=active]:text-gray-900"
            >
              {isAdmin ? "Все задачи" : "Мои задачи"}
            </TabsTrigger>
            {isAdmin && (
              <TabsTrigger
                value="monitoring"
                className="text-xs text-white data-[state=active]:bg-white data-[state=active]:text-gray-900"
              >
                Мониторинг
              </TabsTrigger>
            )}
            <TabsTrigger
              value="profile"
              className="text-xs text-white data-[state=active]:bg-white data-[state=active]:text-gray-900"
            >
              Профиль
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-4">
            {/* Task Progress */}
            <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-lg text-gray-900">
                  <Target className="w-5 h-5 text-blue-600" />
                  {isAdmin ? "Общий прогресс команды" : "Мой прогресс"}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between text-sm text-gray-700">
                    <span>Выполнено задач</span>
                    <span className="font-medium">{Math.round(progressPercentage)}%</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-3">
                    <div
                      className="bg-blue-600 h-3 rounded-full transition-all duration-300"
                      style={{ width: `${progressPercentage}%` }}
                    />
                  </div>
                  <div className="flex justify-between text-xs text-gray-500">
                    <span>
                      {completedTasks} из {totalTasks} задач
                    </span>
                    <span>
                      {isAdmin ? "Всего в команде" : "Мои задачи"}: {totalTasks}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Quick Stats */}
            <div className="grid grid-cols-2 gap-4">
              <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-orange-100 rounded-lg">
                      <Calendar className="w-5 h-5 text-orange-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-medium">{isAdmin ? "Всего задач" : "Мои задачи"}</p>
                      <p className="text-2xl font-bold text-gray-900">{isAdmin ? tasks.length : myTasks.length}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
              <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
                <CardContent className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-green-100 rounded-lg">
                      <TrendingUp className="w-5 h-5 text-green-600" />
                    </div>
                    <div>
                      <p className="text-xs text-gray-500 font-medium">Выполнено</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {isAdmin
                          ? tasks.filter((t) => t.status === "completed").length
                          : myTasks.filter((t) => t.status === "completed").length}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Urgent Tasks - только свои для всех */}
            <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg text-gray-900">Мои приоритетные задачи</CardTitle>
              </CardHeader>
              <CardContent>
                {urgentTasks.length > 0 ? (
                  <div className="space-y-3">
                    {urgentTasks.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between p-4 bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl border border-gray-200"
                      >
                        <div className="flex-1">
                          <p className="font-semibold text-sm text-gray-900">{task.title}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge
                              variant={task.priority === "urgent" ? "destructive" : "secondary"}
                              className="text-xs font-medium"
                            >
                              {task.priority === "urgent" ? "Срочный" : "Высокий"}
                            </Badge>
                            <span className="text-xs text-gray-500 font-medium">
                              {new Date(task.deadline).toLocaleDateString("ru-RU")}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-500 text-center py-8 text-sm">Нет приоритетных задач</p>
                )}
              </CardContent>
            </Card>

            {/* Quick Actions */}
            <div className="grid grid-cols-2 gap-4">
              <Button
                onClick={() => setIsCreateTaskOpen(true)}
                className="h-14 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700 text-white font-semibold shadow-xl"
              >
                <Plus className="w-5 h-5 mr-2" />
                Новая задача
              </Button>
              <Button
                variant="outline"
                className="h-14 bg-white/90 backdrop-blur-sm border-white/50 text-gray-700 font-semibold hover:bg-white shadow-xl"
                onClick={() => setActiveTab(isAdmin ? "monitoring" : "tasks")}
              >
                {isAdmin ? (
                  <>
                    <Monitor className="w-5 h-5 mr-2" />
                    Мониторинг
                  </>
                ) : (
                  <>
                    <Users className="w-5 h-5 mr-2" />
                    Мои задачи
                  </>
                )}
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="tasks">
            <TaskBoard />
          </TabsContent>

          {isAdmin && (
            <TabsContent value="monitoring">
              <AdminMonitoring />
            </TabsContent>
          )}

          <TabsContent value="profile">
            <UserProfile />
          </TabsContent>
        </Tabs>

        <CreateTaskModal open={isCreateTaskOpen} onOpenChange={setIsCreateTaskOpen} />
      </div>
    </div>
  )
}
