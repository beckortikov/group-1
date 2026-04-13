"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Monitor, User, Target, TrendingUp, Clock, Search, Filter, Send, AlertTriangle } from "lucide-react"
import { useTaskStore } from "@/lib/store"
import { useState } from "react"

const statusLabels = {
  planned: "Запланирован",
  "in_progress": "В процессе",
  completed: "Выполнен",
}

const priorityLabels = {
  medium: "Средний",
  high: "Высокий",
  urgent: "Срочный",
}

const priorityColors = {
  medium: "bg-yellow-500",
  high: "bg-orange-500",
  urgent: "bg-red-500",
}

export default function AdminMonitoring() {
  const { tasks, allUsers } = useTaskStore()
  const [selectedUser, setSelectedUser] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [searchTerm, setSearchTerm] = useState("")

  // Фильтрация задач
  const filteredTasks = tasks.filter((task) => {
    const matchesUser = selectedUser === "all" || task.assignee_id === Number(selectedUser)
    const matchesStatus = statusFilter === "all" || task.status === statusFilter
    const matchesSearch =
      task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()))
    return matchesUser && matchesStatus && matchesSearch
  })

  // Статистика по пользователям
  const userStats = allUsers.map((user) => {
    const userTasks = tasks.filter((task) => task.assignee_id === user.id)
    const completedTasks = userTasks.filter((task) => task.status === "completed")
    const inProgressTasks = userTasks.filter((task) => task.status === "in_progress")
    const plannedTasks = userTasks.filter((task) => task.status === "planned")
    const urgentTasks = userTasks.filter((task) => task.priority === "urgent")

    const completionRate = userTasks.length > 0 ? (completedTasks.length / userTasks.length) * 100 : 0

    return {
      user,
      totalTasks: userTasks.length,
      completedTasks: completedTasks.length,
      inProgressTasks: inProgressTasks.length,
      plannedTasks: plannedTasks.length,
      urgentTasks: urgentTasks.length,
      completionRate,
    }
  })

  // Общая статистика
  const totalTasks = tasks.length
  const totalCompleted = tasks.filter((task) => task.status === "completed").length
  const totalInProgress = tasks.filter((task) => task.status === "in_progress").length
  const totalPlanned = tasks.filter((task) => task.status === "planned").length
  const totalUrgent = tasks.filter((task) => task.priority === "urgent").length
  const totalWithTelegram = allUsers.filter((u) => u.tg_chat_id).length
  const totalUsersCount = allUsers.length

  const overallProgress = totalTasks > 0 ? (totalCompleted / totalTasks) * 100 : 0

  return (
    <div className="space-y-4">
      {/* Header */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <Monitor className="w-5 h-5 text-purple-600" />
            Мониторинг задач команды
          </CardTitle>
        </CardHeader>
      </Card>

      {/* Overall Statistics */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <TrendingUp className="w-5 h-5 text-green-600" />
            Общая статистика
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div className="text-center p-3 bg-blue-50 rounded-lg">
              <Target className="w-5 h-5 text-blue-600 mx-auto mb-1" />
              <p className="text-xl font-bold text-blue-600">{totalTasks}</p>
              <p className="text-xs text-gray-600">Всего задач</p>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg">
              <TrendingUp className="w-5 h-5 text-green-600 mx-auto mb-1" />
              <p className="text-xl font-bold text-green-600">{totalCompleted}</p>
              <p className="text-xs text-gray-600">Выполнено</p>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded-lg">
              <Clock className="w-5 h-5 text-yellow-600 mx-auto mb-1" />
              <p className="text-xl font-bold text-yellow-600">{totalInProgress}</p>
              <p className="text-xs text-gray-600">В процессе</p>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg">
              <Target className="w-5 h-5 text-red-600 mx-auto mb-1" />
              <p className="text-xl font-bold text-red-600">{totalUrgent}</p>
              <p className="text-xs text-gray-600">Срочных</p>
            </div>
            <div className="text-center p-3 bg-purple-50 rounded-lg col-span-2">
              <Send className="w-5 h-5 text-purple-600 mx-auto mb-1" />
              <p className="text-xl font-bold text-purple-600">
                {totalWithTelegram}/{totalUsersCount}
              </p>
              <p className="text-xs text-gray-600">С привязанным Telegram</p>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between text-sm text-gray-700">
              <span>Общий прогресс</span>
              <span className="font-medium">{Math.round(overallProgress)}%</span>
            </div>
            <Progress value={overallProgress} className="h-3" />
          </div>
        </CardContent>
      </Card>

      {/* User Statistics */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <User className="w-5 h-5 text-blue-600" />
            Статистика по участникам
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {userStats.map((stat) => (
              <div key={stat.user.id} className="p-4 bg-gray-50 rounded-lg border border-gray-200">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center text-white text-sm font-bold">
                      {stat.user.username.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{stat.user.username}</h4>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge variant={stat.user.role === "admin" ? "default" : "secondary"} className="text-[10px] h-4">
                          {stat.user.role === "admin" ? "Админ" : "Участник"}
                        </Badge>
                        {stat.user.tg_chat_id ? (
                          <Badge className="bg-blue-100 text-blue-600 hover:bg-blue-100 border-0 text-[9px] h-4 flex items-center gap-0.5 px-1.5">
                            <Send className="w-2 h-2" />
                            ОК
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-100 text-amber-600 hover:bg-amber-100 border-0 text-[9px] h-4 flex items-center gap-0.5 px-1.5">
                            <AlertTriangle className="w-2 h-2" />
                            Без TG
                          </Badge>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-gray-900">{Math.round(stat.completionRate)}%</p>
                    <p className="text-xs text-gray-500">эффективность</p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div>
                    <p className="text-sm font-bold text-gray-900">{stat.totalTasks}</p>
                    <p className="text-xs text-gray-500">Всего</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-green-600">{stat.completedTasks}</p>
                    <p className="text-xs text-gray-500">Готово</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-blue-600">{stat.inProgressTasks}</p>
                    <p className="text-xs text-gray-500">В работе</p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-red-600">{stat.urgentTasks}</p>
                    <p className="text-xs text-gray-500">Срочных</p>
                  </div>
                </div>

                <div className="mt-3">
                  <Progress value={stat.completionRate} className="h-2" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Task Filters */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-gray-900">
            <Filter className="w-5 h-5 text-gray-600" />
            Детальный просмотр задач
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <Input
                placeholder="Поиск задач..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 bg-white border-gray-300 text-gray-900 placeholder-gray-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Select value={selectedUser} onValueChange={setSelectedUser}>
                <SelectTrigger className="bg-white border-gray-300 text-gray-900">
                  <SelectValue placeholder="Пользователь" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200">
                  <SelectItem value="all" className="text-gray-900">
                    Все пользователи
                  </SelectItem>
                  {allUsers.map((user) => (
                    <SelectItem key={user.id} value={String(user.id)} className="text-gray-900">
                      {user.username}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="bg-white border-gray-300 text-gray-900">
                  <SelectValue placeholder="Статус" />
                </SelectTrigger>
                <SelectContent className="bg-white border border-gray-200">
                  <SelectItem value="all" className="text-gray-900">
                    Все статусы
                  </SelectItem>
                  <SelectItem value="planned" className="text-gray-900">
                    Запланирован
                  </SelectItem>
                  <SelectItem value="in_progress" className="text-gray-900">
                    В процессе
                  </SelectItem>
                  <SelectItem value="completed" className="text-gray-900">
                    Выполнен
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {/* Task List */}
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {filteredTasks.length > 0 ? (
              filteredTasks.map((task) => {
                const assignee = allUsers.find((user) => user.id === task.assignee_id)
                return (
                  <div key={task.id} className="p-3 bg-gray-50 rounded-lg border border-gray-200">
                    <div className="flex items-start justify-between mb-2">
                      <h4 className="font-semibold text-sm text-gray-900">{task.title}</h4>
                      <div
                        className={`w-2 h-2 rounded-full ${priorityColors[task.priority as keyof typeof priorityColors]} flex-shrink-0 mt-1`}
                      />
                    </div>

                    <p className="text-xs text-gray-600 mb-2 line-clamp-2">{task.description}</p>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Badge
                          variant={
                            task.status === "completed"
                              ? "default"
                              : task.status === "in_progress"
                                ? "secondary"
                                : "outline"
                          }
                          className="text-xs"
                        >
                          {statusLabels[task.status as keyof typeof statusLabels]}
                        </Badge>
                        <Badge variant="outline" className="text-xs">
                          {priorityLabels[task.priority as keyof typeof priorityLabels]}
                        </Badge>
                      </div>

                      <div className="text-right">
                        <p className="text-xs font-medium text-gray-900">{assignee?.username}</p>
                        <p className="text-xs text-gray-500">{new Date(task.deadline).toLocaleDateString("ru-RU")}</p>
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <div className="text-center py-8 text-gray-500 text-sm">Задачи не найдены</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
