"use client"

import type React from "react"

import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Label } from "@/components/ui/label"
import { Checkbox } from "@/components/ui/checkbox"
import { useTaskStore } from "@/lib/store"
import { createTask } from "@/lib/api-client"
import { useToast } from "@/components/ui/use-toast"
import { Loader2, Users } from "lucide-react"

interface CreateTaskModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

export default function CreateTaskModal({ open, onOpenChange }: CreateTaskModalProps) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [priority, setPriority] = useState("medium")
  const [deadline, setDeadline] = useState("")
  const [assigneeId, setAssigneeId] = useState("")
  const [assignToAll, setAssignToAll] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { addTask, user, teamMembers, allUsers, isAdmin } = useTaskStore()
  const { toast } = useToast()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!title.trim() || !deadline) {
      toast({
        title: "Ошибка валидации",
        description: "Заполните все обязательные поля",
        variant: "destructive",
      })
      return
    }

    try {
      setIsSubmitting(true)

      if (isAdmin && assignToAll) {
        // Создаем задачу для всех пользователей
        const allUserIds = allUsers.map((u) => u.id)

        for (const userId of allUserIds) {
          const newTaskData = {
            title: title.trim(),
            description: description.trim(),
            assignee_id: userId,
            creator_id: user?.id || 1,
            status: "planned",
            priority: priority as "medium" | "high" | "urgent",
            deadline,
          }

          const createdTask = await createTask(newTaskData)
          addTask(createdTask)
        }

        toast({
          title: "Задачи созданы",
          description: `Задача назначена всем участникам (${allUserIds.length} человек)`,
        })
      } else {
        // Создаем задачу для одного пользователя
        const finalAssigneeId = isAdmin && assigneeId ? Number(assigneeId) : user?.id

        if (!finalAssigneeId) {
          throw new Error("Не удалось определить исполнителя")
        }

        const newTaskData = {
          title: title.trim(),
          description: description.trim(),
          assignee_id: finalAssigneeId,
          creator_id: user?.id || 1,
          status: "planned",
          priority: priority as "medium" | "high" | "urgent",
          deadline,
        }

        const createdTask = await createTask(newTaskData)
        addTask(createdTask)

        toast({
          title: "Задача создана",
          description: "Новая задача успешно добавлена",
        })
      }

      // Сбрасываем форму
      setTitle("")
      setDescription("")
      setPriority("medium")
      setDeadline("")
      setAssigneeId("")
      setAssignToAll(false)

      onOpenChange(false)
    } catch (error) {
      console.error("Failed to create task:", error)
      toast({
        title: "Ошибка",
        description: "Не удалось создать задачу",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md bg-white border border-gray-200 shadow-xl">
        <DialogHeader className="border-b border-gray-100 pb-4">
          <DialogTitle className="text-xl font-bold text-gray-900">Создать новую задачу</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 pt-4">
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

          {/* Назначение задачи (только для админа) */}
          {isAdmin && (
            <div className="space-y-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="assign-to-all"
                  checked={assignToAll}
                  onCheckedChange={setAssignToAll}
                  disabled={isSubmitting}
                />
                <Label htmlFor="assign-to-all" className="text-sm font-semibold text-gray-900 flex items-center gap-2">
                  <Users className="w-4 h-4" />
                  Назначить всем участникам
                </Label>
              </div>

              {!assignToAll && (
                <div className="space-y-2">
                  <Label className="text-sm font-semibold text-gray-900">Исполнитель</Label>
                  <Select value={assigneeId} onValueChange={setAssigneeId} disabled={isSubmitting}>
                    <SelectTrigger className="bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500">
                      <SelectValue placeholder="Выберите исполнителя" />
                    </SelectTrigger>
                    <SelectContent className="bg-white border border-gray-200 shadow-lg">
                      <SelectItem value={String(user?.id || "")} className="text-gray-900 hover:bg-gray-100">
                        Я ({user?.username})
                      </SelectItem>
                      {teamMembers.map((member) => (
                        <SelectItem
                          key={member.id}
                          value={String(member.id)}
                          className="text-gray-900 hover:bg-gray-100"
                        >
                          {member.username}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="deadline" className="text-sm font-semibold text-gray-900">
              Дедлайн *
            </Label>
            <Input
              id="deadline"
              type="date"
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              required
              disabled={isSubmitting}
              className="bg-white border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500"
            />
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-100">
            <Button
              type="submit"
              className="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-semibold"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Создание...
                </>
              ) : assignToAll ? (
                "Создать для всех"
              ) : (
                "Создать задачу"
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
              className="bg-white border-gray-300 text-gray-700 hover:bg-gray-50"
            >
              Отмена
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
