export interface PaymentVerification {
  confirmed: boolean
  reference: string
  amountMinorUnits: number
}

export interface PaymentProvider {
  verify(reference: string): Promise<PaymentVerification>
}
