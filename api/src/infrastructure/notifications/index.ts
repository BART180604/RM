export type NotificationChannel = 'PUSH' | 'SMS' | 'WHATSAPP'

export interface NotificationDispatcher {
  send(channel: NotificationChannel, target: string, template: string, payload: Record<string, unknown>): Promise<void>
}
