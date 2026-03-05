"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Search, Plus, Trash2, User, Pencil, Paperclip, MessageCircle } from "lucide-react"
import { useTaskStore } from "@/lib/store"
import CreateTaskModal from "./create-task-modal"
import EditTaskModal from "./edit-task-modal"
import { updateTask, deleteTask as apiDeleteTask, type ApiTask } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const statusColumns = [
  { id: "planned", title: "Запланирован", color: "bg-gray-100" },
  { id: "in_progress", title: "В процессе", color: "bg-blue-100" },
  { id: "completed", title: "Выполнен", color: "bg-green-100" },
]

const priorityColors = {
  medium: "bg-yellow-500",
  high: "bg-orange-500",
  urgent: "bg-red-500",
}

const priorityLabels = {
  medium: "Средний",
  high: "Высокий",
  urgent: "Срочный",
}

export default function TaskBoard() {
  const [searchTerm, setSearchTerm] = useState("")
  const [filterPriority, setFilterPriority] = useState("all")
  const [filterUser, setFilterUser] = useState("all")
  const [isCreateTaskOpen, setIsCreateTaskOpen] = useState(false)
  const [isEditTaskOpen, setIsEditTaskOpen] = useState(false)
  const [editingTask, setEditingTask] = useState<ApiTask | null>(null)
  const [editDefaultTab, setEditDefaultTab] = useState<"edit" | "comments">("comments")
  const { tasks, updateTaskStatus, user, deleteTask, isAdmin, allUsers } = useTaskStore()
  const { toast } = useToast()

  // Фильтрация задач в зависимости от роли пользователя
  const getFilteredTasks = () => {
    let userTasks = tasks

    // Если не админ, показываем только свои задачи
    if (!isAdmin) {
      userTasks = tasks.filter((task) => task.assignee_id === user?.id)
    }

    // Применяем фильтры
    return userTasks.filter((task) => {
      const matchesSearch =
        task.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (task.description && task.description.toLowerCase().includes(searchTerm.toLowerCase()))
      const matchesPriority = filterPriority === "all" || task.priority === filterPriority
      const matchesUser = filterUser === "all" || task.assignee_id === Number(filterUser)
      return matchesSearch && matchesPriority && matchesUser
    })
  }

  const filteredTasks = getFilteredTasks()

  const handleStatusChange = async (taskId: number, newStatus: string) => {
    try {
      updateTaskStatus(taskId, newStatus)

      await updateTask(taskId, {
        status: newStatus,
        user_id: user?.id,
      } as any)

      toast({
        title: "Статус обновлен",
        description: `Задача перемещена в статус "${statusColumns.find((col) => col.id === newStatus)?.title || newStatus
          }"`,
      })
    } catch (error) {
      console.error("Failed to update task status:", error)
      toast({
        title: "Ошибка",
        description: "Не удалось обновить статус задачи",
        variant: "destructive",
      })
    }
  }

  const handleDeleteTask = async (taskId: number) => {
    try {
      // Удаляем задачу из локального состояния
      deleteTask(taskId)

      // Удаляем задачу на сервере
      await apiDeleteTask(taskId)

      toast({
        title: "Задача удалена",
        description: "Задача успешно удалена",
      })
    } catch (error) {
      console.error("Failed to delete task:", error)
      toast({
        title: "Ошибка",
        description: "Не удалось удалить задачу",
        variant: "destructive",
      })
    }
  }

  // Получаем информацию о пользователе по ID
  const getUserById = (userId: number) => {
    return allUsers.find((u) => u.id === userId)
  }

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
          <Input
            placeholder="Поиск задач..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10 bg-white/95 border-gray-300 text-gray-900 placeholder-gray-500"
          />
        </div>

        <div className="flex gap-2">
          <Select value={filterPriority} onValueChange={setFilterPriority}>
            <SelectTrigger className="flex-1 bg-white/95 border-gray-300 text-gray-900">
              <SelectValue placeholder="Приоритет" />
            </SelectTrigger>
            <SelectContent className="bg-white border border-gray-200">
              <SelectItem value="all" className="text-gray-900">
                Все приоритеты
              </SelectItem>
              <SelectItem value="medium" className="text-gray-900">
                Средний
              </SelectItem>
              <SelectItem value="high" className="text-gray-900">
                Высокий
              </SelectItem>
              <SelectItem value="urgent" className="text-gray-900">
                Срочный
              </SelectItem>
            </SelectContent>
          </Select>

          {/* Фильтр по пользователю (только для админа) */}
          {isAdmin && (
            <Select value={filterUser} onValueChange={setFilterUser}>
              <SelectTrigger className="flex-1 bg-white/95 border-gray-300 text-gray-900">
                <SelectValue placeholder="Участник" />
              </SelectTrigger>
              <SelectContent className="bg-white border border-gray-200">
                <SelectItem value="all" className="text-gray-900">
                  Все участники
                </SelectItem>
                {allUsers.map((u) => (
                  <SelectItem key={u.id} value={String(u.id)} className="text-gray-900">
                    {u.username}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}

          <Button
            onClick={() => setIsCreateTaskOpen(true)}
            size="sm"
            className="bg-blue-600 hover:bg-blue-700 text-white"
          >
            <Plus className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Header Info */}
      <Card className="bg-white/95 backdrop-blur-sm border-0 shadow-xl">
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <User className="w-5 h-5 text-blue-600" />
              <span className="font-semibold text-gray-900">{isAdmin ? "Все задачи команды" : "Мои задачи"}</span>
            </div>
            <Badge variant="secondary" className="text-sm">
              {filteredTasks.length} задач
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Kanban Board with Tabs */}
      <Tabs defaultValue="planned" className="w-full">
        <TabsList className="grid w-full grid-cols-3 mb-4 h-auto bg-gray-100/50 p-1">
          {statusColumns.map((column) => {
            const count = filteredTasks.filter((task) => task.status === column.id).length
            return (
              <TabsTrigger
                key={column.id}
                value={column.id}
                className="relative h-auto py-2 px-1 text-xs data-[state=active]:bg-white data-[state=active]:shadow-sm"
              >
                <span className="truncate mr-1">{column.title}</span>
                <Badge
                  variant="secondary"
                  className="bg-gray-200 text-gray-700 hover:bg-gray-300 text-[10px] px-1.5 h-5 min-w-[1.25rem] justify-center"
                >
                  {count}
                </Badge>
              </TabsTrigger>
            )
          })}
        </TabsList>

        {statusColumns.map((column) => {
          const columnTasks = filteredTasks.filter((task) => task.status === column.id)

          return (
            <TabsContent key={column.id} value={column.id} className="space-y-4">
              <div className="space-y-2">
                {columnTasks.map((task) => {
                  const assignee = getUserById(task.assignee_id)
                  const canEdit = task.assignee_id === user?.id || isAdmin

                  return (
                    <Card
                      key={task.id}
                      className="cursor-pointer hover:shadow-md transition-shadow bg-white border-gray-200"
                      onClick={() => {
                        setEditingTask(task)
                        setEditDefaultTab("comments")
                        setIsEditTaskOpen(true)
                      }}
                    >
                      <CardContent className="p-4">
                        <div className="space-y-2">
                          <div className="flex items-start justify-between">
                            <h4 className="font-semibold text-sm leading-tight text-gray-900">{task.title}</h4>
                            <div
                              className={`w-2 h-2 rounded-full ${priorityColors[task.priority as keyof typeof priorityColors]} flex-shrink-0 mt-1`}
                            />
                          </div>

                          <p className="text-xs text-gray-600">{task.description}</p>

                          {/* Информация об исполнителе (для админа) - Beautiful Pill Version */}
                          {isAdmin && assignee && (
                            <div className="flex items-center gap-1.5 px-2 py-0.5 bg-slate-50 rounded-full border border-slate-100 w-fit mt-1 shadow-sm transition-colors hover:bg-slate-100">
                              <div className="w-4 h-4 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white text-[8px] font-bold shadow-inner flex-shrink-0">
                                {assignee.username.charAt(0).toUpperCase()}
                              </div>
                              <span className="text-[10px] font-medium text-slate-700 whitespace-nowrap">
                                {assignee.username}
                              </span>
                            </div>
                          )}

                          <div className="flex items-center justify-between">
                            <Badge variant="secondary" className="text-xs bg-gray-100 text-gray-700">
                              {priorityLabels[task.priority as keyof typeof priorityLabels]}
                            </Badge>

                            <div className="flex items-center gap-2">
                              {/* Attachments indicator */}
                              {Number(task.attachments_count) > 0 && (
                                <div className="flex items-center gap-1 text-blue-500" title={`${task.attachments_count} прикреплённых файла(ов)`}>
                                  <Paperclip className="w-3 h-3" />
                                  <span className="text-[10px] font-semibold">{task.attachments_count}</span>
                                </div>
                              )}
                              {/* Comments indicator */}
                              {Number(task.comments_count) > 0 && (
                                <div className="flex items-center gap-1 text-gray-400" title={`${task.comments_count} комментариев`}>
                                  <MessageCircle className="w-3 h-3" />
                                  <span className="text-[10px]">{task.comments_count}</span>
                                </div>
                              )}
                              <span className="text-xs text-gray-500 font-medium">
                                {new Date(task.deadline).toLocaleDateString("ru-RU")}
                              </span>
                            </div>
                          </div>

                          <div className="flex justify-between items-center pt-2">

                            {canEdit && (
                              <div className="flex gap-1">
                                {statusColumns.map((status) => (
                                  <Button
                                    key={status.id}
                                    variant={task.status === status.id ? "default" : "outline"}
                                    size="sm"
                                    className={`text-xs h-6 px-2 ${task.status === status.id
                                      ? "bg-blue-600 text-white"
                                      : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
                                      }`}
                                    onClick={(e) => {
                                      e.stopPropagation() // Prevent card click
                                      handleStatusChange(task.id, status.id)
                                    }}
                                  >
                                    {status.title}
                                  </Button>
                                ))}
                              </div>
                            )}

                            <div className="flex items-center gap-1">
                              {canEdit && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-gray-600 hover:text-gray-900 hover:bg-gray-50 p-1 h-6 w-6"
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    setEditingTask(task)
                                    setEditDefaultTab("edit")
                                    setIsEditTaskOpen(true)
                                  }}
                                >
                                  <Pencil className="w-4 h-4" />
                                </Button>
                              )}

                              {isAdmin && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 h-6 w-6"
                                  onClick={(e) => {
                                    e.stopPropagation() // Prevent card click
                                    handleDeleteTask(task.id)
                                  }}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )
                })}

                {columnTasks.length === 0 && (
                  <div className="text-center py-12 text-gray-500 text-sm bg-white/50 rounded-lg border border-gray-200">
                    <p>Нет задач в статусе "{column.title}"</p>
                  </div>
                )}
              </div>
            </TabsContent>
          )
        })}
      </Tabs>

      <CreateTaskModal open={isCreateTaskOpen} onOpenChange={setIsCreateTaskOpen} />
      <EditTaskModal open={isEditTaskOpen} onOpenChange={(open) => {
        setIsEditTaskOpen(open)
        if (!open) setEditingTask(null)
      }} task={editingTask} defaultTab={editDefaultTab} />
    </div>
  )
}
