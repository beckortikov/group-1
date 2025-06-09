"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  User,
  Trophy,
  Target,
  Calendar,
  Settings,
  Bell,
  LogOut,
  UserPlus,
  UserX,
  Shield,
  AlertTriangle,
  RefreshCw,
} from "lucide-react"
import { useTaskStore } from "@/lib/store"
import { useState } from "react"
import { useToast } from "@/components/ui/use-toast"
import { resetAllAuthData } from "@/lib/api-client"

export default function UserProfile() {
  const { user, tasks, logout, isAdmin, allUsers, deleteUser, updateUserRole, forceRefreshData } = useTaskStore()
  const [notifications, setNotifications] = useState(true)
  const [darkMode, setDarkMode] = useState(false)
  const [selectedUserId, setSelectedUserId] = useState("")
  const [selectedRole, setSelectedRole] = useState("")
  const [isResetting, setIsResetting] = useState(false)
  const { toast } = useToast()

  if (!user) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Пользователь не найден</p>
      </div>
    )
  }

  const myTasks = tasks.filter((task) => task.assignee_id === user.id)
  const completedTasks = myTasks.filter((task) => task.status === "completed")
  const inProgressTasks = myTasks.filter((task) => task.status === "in-progress")

  const completionRate = myTasks.length > 0 ? Math.round((completedTasks.length / myTasks.length) * 100) : 0

  const tasksByPriority = {
    urgent: myTasks.filter((task) => task.priority === "urgent").length,
    high: myTasks.filter((task) => task.priority === "high").length,
    medium: myTasks.filter((task) => task.priority === "medium").length,
  }

  const handleLogout = () => {
    logout()
  }

  const handleRefreshData = async () => {
    try {
      await forceRefreshData()
      toast({
        title: "Данные обновлены",
        description: "Данные синхронизированы с сервером",
      })
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось обновить данные",
        variant: "destructive",
      })
    }
  }

  const handleUpdateUserRole = async () => {
    if (!selectedUserId || !selectedRole) {
      toast({
        title: "Ошибка",
        description: "Выберите пользователя и роль",
        variant: "destructive",
      })
      return
    }

    try {
      await updateUserRole(Number(selectedUserId), selectedRole)
      toast({
        title: "Роль обновлена",
        description: "Роль пользователя успешно изменена",
      })
      setSelectedUserId("")
      setSelectedRole("")
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось изменить роль пользователя",
        variant: "destructive",
      })
    }
  }

  const handleDeleteUser = async () => {
    if (!selectedUserId) {
      toast({
        title: "Ошибка",
        description: "Выберите пользователя для удаления",
        variant: "destructive",
      })
      return
    }

    if (Number(selectedUserId) === user.id) {
      toast({
        title: "Ошибка",
        description: "Нельзя удалить самого себя",
        variant: "destructive",
      })
      return
    }

    try {
      await deleteUser(Number(selectedUserId))
      toast({
        title: "Пользователь удален",
        description: "Пользователь успешно удален",
      })
      setSelectedUserId("")
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось удалить пользователя",
        variant: "destructive",
      })
    }
  }

  const handleCompleteReset = async () => {
    if (
      !window.confirm(
        "⚠️ ВНИМАНИЕ! Это действие полностью очистит ВСЮ базу данных:\n\n" +
          "• Все пользователи будут удалены\n" +
          "• Все задачи будут удалены\n" +
          "• Все данные будут потеряны\n\n" +
          "Вы уверены, что хотите продолжить?",
      )
    ) {
      return
    }

    setIsResetting(true)
    try {
      console.log("Starting complete system reset...")
      await resetAllAuthData()

      toast({
        title: "Система полностью сброшена",
        description: "Все данные удалены. Перенаправление на главную страницу...",
      })

      // Перенаправляем на главную страницу через 2 секунды
      setTimeout(() => {
        window.location.href = "/"
      }, 2000)
    } catch (error) {
      console.error("Complete reset error:", error)
      toast({
        title: "Ошибка сброса",
        description: error instanceof Error ? error.message : "Не удалось сбросить систему",
        variant: "destructive",
      })
    } finally {
      setIsResetting(false)
    }
  }

  const otherUsers = allUsers.filter((u) => u.id !== user.id)

  return (
    <div className="space-y-4">
      {/* User Info */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <User className="w-5 h-5 text-blue-600" />
            Профиль пользователя
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center text-white text-xl font-bold">
              {user.username.charAt(0).toUpperCase()}
            </div>
            <div>
              <h3 className="font-bold text-lg text-gray-900">{user.username}</h3>
              <Badge variant={user.role === "admin" ? "default" : "secondary"}>
                {user.role === "admin" ? "Администратор" : "Участник"}
              </Badge>
              <p className="text-sm text-gray-500 mt-1">ID: {user.telegram_id}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistics */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <Trophy className="w-5 h-5 text-yellow-600" />
            Моя статистика
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center p-4 bg-blue-50 rounded-lg">
              <Target className="w-6 h-6 text-blue-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-blue-600">{myTasks.length}</p>
              <p className="text-sm text-gray-600">Всего задач</p>
            </div>

            <div className="text-center p-4 bg-green-50 rounded-lg">
              <Trophy className="w-6 h-6 text-green-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-green-600">{completedTasks.length}</p>
              <p className="text-sm text-gray-600">Выполнено</p>
            </div>

            <div className="text-center p-4 bg-yellow-50 rounded-lg">
              <Calendar className="w-6 h-6 text-yellow-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-yellow-600">{inProgressTasks.length}</p>
              <p className="text-sm text-gray-600">В работе</p>
            </div>

            <div className="text-center p-4 bg-purple-50 rounded-lg">
              <Target className="w-6 h-6 text-purple-600 mx-auto mb-2" />
              <p className="text-2xl font-bold text-purple-600">{completionRate}%</p>
              <p className="text-sm text-gray-600">Эффективность</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Task Distribution */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="text-gray-900">Распределение задач по приоритету</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full" />
                <span className="text-sm text-gray-700">Срочный</span>
              </div>
              <Badge variant="destructive">{tasksByPriority.urgent}</Badge>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full" />
                <span className="text-sm text-gray-700">Высокий</span>
              </div>
              <Badge variant="secondary">{tasksByPriority.high}</Badge>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                <span className="text-sm text-gray-700">Средний</span>
              </div>
              <Badge variant="secondary">{tasksByPriority.medium}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Admin Panel */}
      {isAdmin && (
        <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-gray-900">
              <Shield className="w-5 h-5 text-purple-600" />
              Панель администратора
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Refresh Data Button */}
            <Button
              variant="outline"
              className="w-full flex items-center gap-2 bg-white border-gray-200 text-gray-700"
              onClick={handleRefreshData}
            >
              <RefreshCw className="w-4 h-4" />
              Обновить данные
            </Button>

            {/* User Selection */}
            {otherUsers.length > 0 && (
              <>
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-gray-900">Выберите пользователя</Label>
                  <Select value={selectedUserId} onValueChange={setSelectedUserId}>
                    <SelectTrigger className="bg-white border-gray-300 text-gray-900">
                      <SelectValue placeholder="Выберите пользователя" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-gray-200">
                      {otherUsers.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)} className="text-gray-900">
                          {u.username} ({u.role === "admin" ? "Админ" : "Участник"})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Role Management */}
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-gray-900">Изменить роль</Label>
                  <div className="flex gap-2">
                    <Select value={selectedRole} onValueChange={setSelectedRole}>
                      <SelectTrigger className="flex-1 bg-white border-gray-300 text-gray-900">
                        <SelectValue placeholder="Выберите роль" />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200">
                        <SelectItem value="participant" className="text-gray-900">
                          Участник
                        </SelectItem>
                        <SelectItem value="admin" className="text-gray-900">
                          Администратор
                        </SelectItem>
                      </SelectContent>
                    </Select>
                    <Button
                      onClick={handleUpdateUserRole}
                      disabled={!selectedUserId || !selectedRole}
                      className="bg-blue-600 hover:bg-blue-700 text-white"
                    >
                      <UserPlus className="w-4 h-4" />
                    </Button>
                  </div>
                </div>

                {/* Delete User */}
                <Button
                  variant="outline"
                  className="w-full text-red-600 hover:text-red-700 border-red-300 hover:border-red-400 flex items-center gap-2"
                  onClick={handleDeleteUser}
                  disabled={!selectedUserId}
                >
                  <UserX className="w-4 h-4" />
                  Удалить выбранного пользователя
                </Button>
              </>
            )}

            {/* Complete System Reset */}
            <div className="pt-4 border-t border-gray-200">
              <Button
                variant="destructive"
                className="w-full flex items-center gap-2"
                onClick={handleCompleteReset}
                disabled={isResetting}
              >
                <AlertTriangle className="w-4 h-4" />
                {isResetting ? "Сброс системы..." : "Полный сброс системы"}
              </Button>
              <p className="text-xs text-gray-500 mt-2 text-center">⚠️ Удалит ВСЕ данные из системы</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Settings */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <Settings className="w-5 h-5 text-gray-600" />
            Настройки
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-gray-500" />
              <Label htmlFor="notifications" className="text-gray-700">
                Уведомления
              </Label>
            </div>
            <Switch id="notifications" checked={notifications} onCheckedChange={setNotifications} />
          </div>

          <div className="flex items-center justify-between">
            <Label htmlFor="dark-mode" className="text-gray-700">
              Темная тема
            </Label>
            <Switch id="dark-mode" checked={darkMode} onCheckedChange={setDarkMode} />
          </div>

          <div className="pt-4 space-y-2">
            <Button variant="outline" className="w-full text-gray-700 border-gray-300">
              Экспорт данных
            </Button>
            <Button
              variant="outline"
              className="w-full text-red-600 hover:text-red-700 border-red-300 hover:border-red-400"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Выйти из аккаунта
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
