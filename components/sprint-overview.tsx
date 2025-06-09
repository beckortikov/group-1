"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Calendar, Target, Users, TrendingUp, Clock } from "lucide-react"
import { useTaskStore } from "@/lib/store"

export default function SprintOverview() {
  const { tasks, currentSprint, teamMembers } = useTaskStore()

  // Если спринт не существует, показываем сообщение
  if (!currentSprint) {
    return (
      <div className="flex items-center justify-center h-64">
        <p className="text-gray-500">Нет активного спринта</p>
      </div>
    )
  }

  const sprintTasks = tasks.filter((task) => task.sprintId === currentSprint.id)
  const completedTasks = sprintTasks.filter((task) => task.status === "completed")
  const inProgressTasks = sprintTasks.filter((task) => task.status === "in-progress")
  const reviewTasks = sprintTasks.filter((task) => task.status === "review")

  const progressPercentage = sprintTasks.length > 0 ? (completedTasks.length / sprintTasks.length) * 100 : 0

  const daysLeft =
    currentSprint && currentSprint.endDate
      ? Math.ceil((new Date(currentSprint.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
      : currentSprint && currentSprint.end_date
        ? Math.ceil((new Date(currentSprint.end_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
        : 0

  const tasksByPriority = {
    critical: sprintTasks.filter((task) => task.priority === "critical").length,
    high: sprintTasks.filter((task) => task.priority === "high").length,
    medium: sprintTasks.filter((task) => task.priority === "medium").length,
    low: sprintTasks.filter((task) => task.priority === "low").length,
  }

  const tasksByCategory = {
    frontend: sprintTasks.filter((task) => task.category === "frontend").length,
    backend: sprintTasks.filter((task) => task.category === "backend").length,
    design: sprintTasks.filter((task) => task.category === "design").length,
    testing: sprintTasks.filter((task) => task.category === "testing").length,
    documentation: sprintTasks.filter((task) => task.category === "documentation").length,
  }

  return (
    <div className="space-y-4">
      {/* Sprint Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-600" />
            {currentSprint.name}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-gray-600 dark:text-gray-400">{currentSprint.description}</p>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-xs text-gray-500">Начало</p>
                <p className="text-sm font-medium">{new Date(currentSprint.startDate).toLocaleDateString("ru-RU")}</p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-gray-500" />
              <div>
                <p className="text-xs text-gray-500">Осталось дней</p>
                <p className="text-sm font-medium">{daysLeft}</p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Progress Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-green-600" />
            Прогресс спринта
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Общий прогресс</span>
              <span className="font-medium">{Math.round(progressPercentage)}%</span>
            </div>
            <Progress value={progressPercentage} className="h-3" />
          </div>

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-gray-500">Всего задач</p>
              <p className="text-xl font-bold">{sprintTasks.length}</p>
            </div>
            <div>
              <p className="text-gray-500">Выполнено</p>
              <p className="text-xl font-bold text-green-600">{completedTasks.length}</p>
            </div>
            <div>
              <p className="text-gray-500">В работе</p>
              <p className="text-xl font-bold text-blue-600">{inProgressTasks.length}</p>
            </div>
            <div>
              <p className="text-gray-500">На проверке</p>
              <p className="text-xl font-bold text-yellow-600">{reviewTasks.length}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tasks by Priority */}
      <Card>
        <CardHeader>
          <CardTitle>Задачи по приоритету</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-red-500 rounded-full" />
                <span className="text-sm">Критический</span>
              </div>
              <Badge variant="destructive">{tasksByPriority.critical}</Badge>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-orange-500 rounded-full" />
                <span className="text-sm">Высокий</span>
              </div>
              <Badge variant="secondary">{tasksByPriority.high}</Badge>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-yellow-500 rounded-full" />
                <span className="text-sm">Средний</span>
              </div>
              <Badge variant="secondary">{tasksByPriority.medium}</Badge>
            </div>

            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 bg-green-500 rounded-full" />
                <span className="text-sm">Низкий</span>
              </div>
              <Badge variant="secondary">{tasksByPriority.low}</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tasks by Category */}
      <Card>
        <CardHeader>
          <CardTitle>Задачи по категориям</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {Object.entries(tasksByCategory).map(([category, count]) => (
              <div key={category} className="flex items-center justify-between">
                <span className="text-sm capitalize">
                  {category === "frontend" && "Фронтенд"}
                  {category === "backend" && "Бэкенд"}
                  {category === "design" && "Дизайн"}
                  {category === "testing" && "Тестирование"}
                  {category === "documentation" && "Документация"}
                </span>
                <Badge variant="outline">{count}</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Team Members */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="w-5 h-5 text-purple-600" />
            Участники команды
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {teamMembers.map((member) => {
              const memberTasks = sprintTasks.filter((task) => task.assigneeId === member.id)
              const memberCompleted = memberTasks.filter((task) => task.status === "completed").length

              return (
                <div key={member.id} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{member.username}</p>
                    <p className="text-xs text-gray-500">
                      {memberCompleted} из {memberTasks.length} задач
                    </p>
                  </div>
                  <Badge variant={member.role === "admin" ? "default" : "secondary"}>
                    {member.role === "admin" ? "Админ" : "Участник"}
                  </Badge>
                </div>
              )
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
