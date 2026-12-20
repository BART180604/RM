import nodemailer from 'nodemailer'
import { env } from '../../config/env'
import { fail } from '../../shared/errors/app-error'

export interface MailMessage {
  to: string
  subject: string
  text: string
}

export interface MailSender {
  /** Faux en production tant qu'aucun prestataire n'est configuré. */
  readonly canDeliver: boolean
  send(message: MailMessage): Promise<void>
}

/**
 * Envoi d'e-mail par API HTTP (contrat JSON simple : from, to, subject, text),
 * sans dépendance. Le prestataire doit accepter ce corps ou l'adaptateur doit
 * être ajusté. En développement, le mode « log » n'écrit jamais le jeton.
 */
export function createMailSender(): MailSender {
  if (env.MAIL_DRIVER === 'smtp') {
    const transporter = nodemailer.createTransport({
      host: env.SMTP_HOST!,
      port: env.SMTP_PORT,
      secure: env.SMTP_SECURE === 'true',
      ...(env.SMTP_USER !== undefined && env.SMTP_PASSWORD !== undefined
        ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD } }
        : {})
    })
    return {
      canDeliver: true,
      async send(message) {
        try {
          await transporter.sendMail({
            from: env.MAIL_FROM,
            to: message.to,
            subject: message.subject,
            text: message.text
          })
        } catch {
          throw fail.internal("L'envoi de l'e-mail a échoué")
        }
      }
    }
  }

  if (env.MAIL_DRIVER === 'http') {
    return {
      canDeliver: true,
      async send(message) {
        const response = await fetch(env.MAIL_API_URL!, {
          method: 'POST',
          headers: {
            'content-type': 'application/json',
            ...(env.MAIL_API_KEY === undefined
              ? {}
              : { authorization: `Bearer ${env.MAIL_API_KEY}` })
          },
          body: JSON.stringify({
            from: env.MAIL_FROM,
            to: message.to,
            subject: message.subject,
            text: message.text
          })
        })
        if (!response.ok) {
          throw fail.internal("L'envoi de l'e-mail a échoué")
        }
      }
    }
  }

  return {
    canDeliver: env.NODE_ENV !== 'production',
    async send(message) {
      if (env.NODE_ENV === 'production') {
        throw fail.internal("Aucun prestataire d'e-mail configuré")
      }
      // Jamais le lien d'activation dans les logs : il contient le jeton.
      console.info(`[mail:log] « ${message.subject} » pour ${message.to}`)
    }
  }
}
