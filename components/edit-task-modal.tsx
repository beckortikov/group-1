"use client"

import type React from "react"

import { useEffect, useMemo, useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useTaskStore } from "@/lib/store"
import { updateTask as apiUpdateTask, type ApiTask } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"
import TaskComments from "@/components/task-comments"
import { MessageCircle, Pencil } from "lucide-react"

interface EditTaskModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  task: ApiTask | null
  defaultTab?: "edit" | "comments"
}

export default function EditTaskModal({ open, onOpenChange, task, defaultTab = "edit" }: EditTaskModalProps) {
  const { updateTask, allUsers, isAdmin } = useTaskStore()
  const { toast } = useToast()

  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState("medium")
  const [deadline, setDeadline] = useState("")
  const [assigneeId, setAssigneeId] = useState<number | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const dateForInput = (value?: string) => {
    if (!value) return ""
    try {
      const d = new Date(value)
      if (Number.isNaN(d.getTime())) return ""
      return d.toISOString().slice(0, 10)
    } catch {
      return ""
    }
  }

  useEffect(() => {
    if (task) {
      setTitle(task.title || "")
      setDescription(task.description || "")
      setPriority(task.priority || "medium")
      setDeadline(dateForInput(task.deadline))
      setAssigneeId(task.assignee_id ?? null)
    }
  }, [task])

  const availableUsers = useMemo(() => allUsers, [allUsers])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!task || isSubmitting) return

    if (!title.trim()) {
      toast({ title: "Ошибка валидации", description: "Введите название задачи", variant: "destructive" })
      return
    }

    try {
      setIsSubmitting(true)

      const updates: Partial<ApiTask> = {
        title: title.trim(),
        description: description.trim(),
        priority,
        deadline,
      }

      if (isAdmin && assigneeId) {
        // Разрешаем администратору менять исполнителя
        ; (updates as any).assignee_id = assigneeId
      }

      const result = await apiUpdateTask(task.id, updates)

      // Обновляем локальное состояние
      updateTask(task.id, result)

      toast({ title: "Задача обновлена", description: "Изменения сохранены" })
      onOpenChange(false)
    } catch (error) {
      console.error("Failed to update task:", error)
      toast({ title: "Ошибка", description: "Не удалось сохранить изменения", variant: "destructive" })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="w-full max-w-lg bg-white border border-gray-200 shadow-xl flex flex-col max-h-[90dvh] p-0">
        <DialogHeader className="border-b border-gray-100 px-4 pt-4 pb-3 flex-shrink-0">
          <DialogTitle className="text-lg font-bold text-gray-900">Задача</DialogTitle>
        </DialogHeader>

        {task && (
          <div className="overflow-y-auto flex-1 px-4 py-3">
            <Tabs defaultValue={defaultTab} key={task.id + defaultTab} className="w-full">
              <TabsList className="w-full mb-4 bg-gray-100">
                <TabsTrigger value="edit" className="flex-1 flex items-center gap-1.5">
                  <Pencil className="w-3.5 h-3.5" />
                  Редактировать
                </TabsTrigger>
                <TabsTrigger value="comments" className="flex-1 flex items-center gap-1.5">
                  <MessageCircle className="w-3.5 h-3.5" />
                  Комментарии
                </TabsTrigger>
              </TabsList>

              <TabsContent value="edit">
                <form onSubmit={handleSubmit} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="title" className="text-sm font-semibold text-gray-900">
                      Название задачи *
                    </Label>
                    <Input
                      id="title"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="Введите название задачи"
                      required
                      disabled={isSubmitting}
                      className="bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="description" className="text-sm font-semibold text-gray-900">
                      Описание
                    </Label>
                    <Textarea
                      id="description"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Опишите задачу подробнее"
                      rows={3}
                      disabled={isSubmitting}
                      className="bg-white border-gray-300 text-gray-900 placeholder-gray-500 focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label className="text-sm font-semibold text-gray-900">Приоритет</Label>
                    <Select value={priority} onValueChange={setPriority} disabled={isSubmitting}>
                      <SelectTrigger className="bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-white border border-gray-200 shadow-lg">
                        <SelectItem value="medium" className="text-gray-900 hover:bg-gray-100">
                          Средний
                        </SelectItem>
                        <SelectItem value="high" className="text-gray-900 hover:bg-gray-100">
                          Высокий
                        </SelectItem>
                        <SelectItem value="urgent" className="text-gray-900 hover:bg-gray-100">
                          Срочный
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="deadline" className="text-sm font-semibold text-gray-900">
                      Дедлайн
                    </Label>
                    <Input
                      id="deadline"
                      type="date"
                      value={deadline}
                      onChange={(e) => setDeadline(e.target.value)}
                      disabled={isSubmitting}
                      className="bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
                    />
                  </div>

                  {isAdmin && (
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold text-gray-900">Исполнитель</Label>
                      <Select
                        value={assigneeId ? String(assigneeId) : undefined}
                        onValueChange={(v) => setAssigneeId(Number(v))}
                        disabled={isSubmitting}
                      >
                        <SelectTrigger className="bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white border border-gray-200 shadow-lg">
                          {availableUsers.map((u) => (
                            <SelectItem key={u.id} value={String(u.id)} className="text-gray-900 hover:bg-gray-100">
                              {u.username}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  <div className="flex justify-end gap-2 pt-2">
                    <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
                      Отмена
                    </Button>
                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white" disabled={isSubmitting}>
                      Сохранить
                    </Button>
                  </div>
                </form>
              </TabsContent>

              <TabsContent value="comments" forceMount className="data-[state=inactive]:hidden">
                <TaskComments taskId={task.id} />
              </TabsContent>
            </Tabs>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
