"use client"

const API_BASE = "/api"

export interface ApiTask {
  id: number
  title: string
  description: string
  assignee_id: number
  creator_id: number
  sprint_id?: number | null
  status: string
  priority: string
  deadline: string
  created_at: string
  updated_at: string
  assignee_name?: string
  creator_name?: string
  comments_count?: number
  attachments_count?: number
}

export interface ApiUser {
  id: number
  telegram_id: string
  username: string
  role: string
  created_at: string
  tg_chat_id?: number | null
}

// Auth API
export async function authenticateUser(telegramData: any): Promise<ApiUser> {
  try {
    const response = await fetch(`${API_BASE}/auth/telegram`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(telegramData),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || "Authentication failed")
    }

    const data = await response.json()
    return data.user
  } catch (error) {
    console.error("Authentication error:", error)
    throw error
  }
}

// Полный сброс всех данных
export async function resetAllAuthData(): Promise<void> {
  try {
    console.log("Starting complete system reset...")

    const response = await fetch(`${API_BASE}/auth/reset`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    })

    console.log("Reset API response status:", response.status)

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("Reset API error:", errorData)
      throw new Error(errorData.error || errorData.details || "Failed to reset all data")
    }

    const data = await response.json()
    console.log("Reset API success:", data)

    // Полная очистка localStorage во всех вкладках
    if (typeof window !== "undefined") {
      console.log("Clearing all localStorage data...")

      // Очищаем наш ключ
      localStorage.removeItem("sprint-tracker-storage")

      // Очищаем все возможные ключи
      const keysToRemove = []
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i)
        if (key && (key.includes("sprint") || key.includes("task") || key.includes("auth"))) {
          keysToRemove.push(key)
        }
      }

      keysToRemove.forEach((key) => localStorage.removeItem(key))

      // Отправляем сигнал другим вкладкам
      localStorage.setItem("complete-reset-trigger", Date.now().toString())
      setTimeout(() => {
        localStorage.removeItem("complete-reset-trigger")
      }, 1000)
    }

    console.log("Complete system reset completed successfully")
  } catch (error) {
    console.error("Complete reset error:", error)
    throw error
  }
}

// Tasks API
export async function getTasks(userId?: number): Promise<ApiTask[]> {
  try {
    const params = new URLSearchParams()
    if (userId) params.append("userId", userId.toString())

    const response = await fetch(`${API_BASE}/tasks?${params}`)
    if (!response.ok) {
      if (response.status === 404) return []
      throw new Error("Failed to fetch tasks")
    }

    const data = await response.json()
    return data.tasks || []
  } catch (error) {
    console.error("Error fetching tasks:", error)
    return []
  }
}

export async function createTask(task: Partial<ApiTask>): Promise<ApiTask> {
  try {
    console.log("Creating task with data:", task)

    const response = await fetch(`${API_BASE}/tasks`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(task),
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      console.error("Create task error response:", errorData)

      // Специальная обработка ошибки дублирования
      if (response.status === 409 && errorData.error === "Duplicate task detected") {
        console.warn("Duplicate task detected, skipping creation")
        throw new Error("DUPLICATE_TASK")
      }

      // Передаем более детальную информацию об ошибке
      const errorMessage = errorData.details || errorData.error || "Failed to create task"
      throw new Error(errorMessage)
    }

    const data = await response.json()
    console.log("Task created successfully:", data)
    return data.task
  } catch (error) {
    console.error("Create task error:", error)
    throw error
  }
}

export async function updateTask(taskId: number, updates: Partial<ApiTask>): Promise<ApiTask> {
  const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates),
  })

  if (!response.ok) throw new Error("Failed to update task")
  const data = await response.json()
  return data.task
}

export async function deleteTask(taskId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
    method: "DELETE",
  })

  if (!response.ok) throw new Error("Failed to delete task")
}

// Users API
export async function getUsers(): Promise<ApiUser[]> {
  try {
    const response = await fetch(`${API_BASE}/users`)
    if (!response.ok) {
      if (response.status === 404) return []
      throw new Error("Failed to fetch users")
    }

    const data = await response.json()
    return data.users || []
  } catch (error) {
    console.error("Error fetching users:", error)
    return []
  }
}

export async function deleteUser(userId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/users/${userId}`, {
    method: "DELETE",
  })

  if (!response.ok) throw new Error("Failed to delete user")
}

export async function updateUserRole(userId: number, role: string): Promise<ApiUser> {
  const response = await fetch(`${API_BASE}/users/${userId}/role`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role }),
  })

  if (!response.ok) throw new Error("Failed to update user role")
  const data = await response.json()
  return data.user
}

// Comments API
export interface ApiAttachment {
  id: number
  comment_id: number
  file_name: string
  file_type: string
  file_size: number
  file_data?: string
}

export interface ApiComment {
  id: number
  task_id: number
  user_id: number
  content: string
  created_at: string
  author_name: string
  attachments: ApiAttachment[]
}

export async function getComments(taskId: number): Promise<ApiComment[]> {
  try {
    const response = await fetch(`${API_BASE}/comments?taskId=${taskId}`)
    if (!response.ok) return []
    const data = await response.json()
    return data.comments || []
  } catch (error) {
    console.error("Error fetching comments:", error)
    return []
  }
}

export async function addComment(taskId: number, userId: number, content: string): Promise<ApiComment> {
  const response = await fetch(`${API_BASE}/comments`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ task_id: taskId, user_id: userId, content }),
  })
  if (!response.ok) throw new Error("Failed to add comment")
  const data = await response.json()
  return data.comment
}

export async function deleteComment(commentId: number): Promise<void> {
  const response = await fetch(`${API_BASE}/comments/${commentId}`, {
    method: "DELETE",
  })
  if (!response.ok) throw new Error("Failed to delete comment")
}

export async function uploadAttachment(commentId: number, file: File): Promise<ApiAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = async () => {
      try {
        const base64 = reader.result as string
        const response = await fetch(`${API_BASE}/upload`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            comment_id: commentId,
            file_name: file.name,
            file_type: file.type,
            file_size: file.size,
            file_data: base64,
          }),
        })
        if (!response.ok) {
          const err = await response.json().catch(() => ({}))
          throw new Error(err.details || err.error || "Upload failed")
        }
        const data = await response.json()
        resolve({ ...data.attachment, file_data: base64 })
      } catch (error) {
        reject(error)
      }
    }
    reader.onerror = () => reject(new Error("Failed to read file"))
    reader.readAsDataURL(file)
  })
}

// Notifications
export async function sendTaskNotification(
  chatIds: number[],
  taskTitle: string,
  assignerName: string,
  deadline?: string,
): Promise<void> {
  if (chatIds.length === 0) return
  try {
    const deadlineText = deadline
      ? `\n📅 Дедлайн: ${new Date(deadline).toLocaleDateString("ru-RU")}`
      : ""
    const message =
      `📋 <b>Вам назначена новая задача!</b>\n\n` +
      `<b>${taskTitle}</b>${deadlineText}\n\n` +
      `👤 Назначил: ${assignerName}`

    await fetch(`/api/notify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ chat_ids: chatIds, message }),
    })
  } catch (error) {
    console.error("Failed to send notification:", error)
    // Don't throw - notifications are non-critical
  }
}

// Seed database
export async function seedDatabase(): Promise<void> {
  try {
    const response = await fetch(`${API_BASE}/seed`, {
      method: "POST",
    })

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}))
      throw new Error(errorData.error || "Failed to seed database")
    }

    const data = await response.json()
    console.log("Seed result:", data.message)
  } catch (error) {
    console.error("Seed database error:", error)
    throw error
  }
}
