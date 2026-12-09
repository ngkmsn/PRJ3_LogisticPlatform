import { useQueryClient } from '@tanstack/react-query'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { createOrder } from '../../api/endpoints'
import { Button, Card, ErrorText, Field, formatMoney } from '../../components/ui'
import { validateOrderForm, type OrderFormFields } from '../../features/rules'
import { color, font, shadow, space } from '../../theme/tokens'

const EMPTY: OrderFormFields = {
  recipientName: '',
  recipientPhone: '',
  deliveryAddress: '',
  notes: '',
  productName: '',
  quantity: '1',
  unitPrice: '',
}

/** Live total for the summary bar (parsed like validateOrderForm); 0 until both fields hold valid numbers. */
function previewTotal(form: OrderFormFields): number {
  const quantity = Number(form.quantity)
  const unitPrice = Number(form.unitPrice.replace(/[,\s]/g, ''))
  if (!Number.isInteger(quantity) || quantity < 1 || !Number.isFinite(unitPrice) || unitPrice <= 0) return 0
  return quantity * unitPrice
}

export default function NewOrder() {
  const queryClient = useQueryClient()
  const insets = useSafeAreaInsets()
  const params = useLocalSearchParams<{ address?: string }>()
  const [form, setForm] = useState<OrderFormFields>(() => ({ ...EMPTY, deliveryAddress: params.address ?? '' }))
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const set = (key: keyof OrderFormFields) => (value: string) => setForm((f) => ({ ...f, [key]: value }))

  async function onSubmit() {
    const result = validateOrderForm(form)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setError(null)
    setSubmitting(true)
    try {
      const order = await createOrder(result.body)
      await queryClient.invalidateQueries({ queryKey: ['my-orders'] })
      router.replace(`/customer/order/${order.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tạo được đơn hàng')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <KeyboardAvoidingView
      style={local.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 0}
    >
      <ScrollView contentContainerStyle={local.content} keyboardShouldPersistTaps="handled">
        <Card>
          <Text style={local.group}>Người nhận</Text>
          <Field label="Họ tên" value={form.recipientName} onChangeText={set('recipientName')} placeholder="Nguyễn Văn A" />
          <Field
            label="Số điện thoại"
            value={form.recipientPhone}
            onChangeText={set('recipientPhone')}
            keyboardType="phone-pad"
            placeholder="0912 345 678"
          />
          <Field
            label="Địa chỉ giao"
            value={form.deliveryAddress}
            onChangeText={set('deliveryAddress')}
            placeholder="Số nhà, đường, quận"
          />
        </Card>

        <Card>
          <Text style={local.group}>Hàng hóa</Text>
          <Field label="Tên hàng" value={form.productName} onChangeText={set('productName')} placeholder="Ví dụ: Sách" />
          <View style={local.pair}>
            <View style={local.half}>
              <Field label="Số lượng" value={form.quantity} onChangeText={set('quantity')} keyboardType="number-pad" />
            </View>
            <View style={local.half}>
              <Field
                label="Đơn giá (₫)"
                value={form.unitPrice}
                onChangeText={set('unitPrice')}
                keyboardType="number-pad"
                placeholder="50000"
              />
            </View>
          </View>
        </Card>

        <Card>
          <Text style={local.group}>Ghi chú</Text>
          <Field label="Ghi chú cho tài xế (không bắt buộc)" value={form.notes} onChangeText={set('notes')} />
        </Card>

        <ErrorText>{error}</ErrorText>
      </ScrollView>

      <View style={[local.bar, { paddingBottom: insets.bottom + space.md }]}>
        <View style={{ flex: 1 }}>
          <Text style={local.totalLabel}>Tổng tiền</Text>
          <Text style={local.total}>{formatMoney(previewTotal(form))}</Text>
        </View>
        <View style={local.submit}>
          <Button title="Tạo đơn" onPress={onSubmit} loading={submitting} />
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}

const local = StyleSheet.create({
  root: { flex: 1, backgroundColor: color.bg },
  content: { padding: space.lg, gap: space.md, paddingBottom: space.xxl },
  group: { fontSize: 15, fontFamily: font.bold, color: color.text },
  pair: { flexDirection: 'row', gap: space.md },
  half: { flex: 1 },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.lg,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    backgroundColor: color.card,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: color.border,
    ...shadow.card,
  },
  totalLabel: { fontSize: 13, fontFamily: font.regular, color: color.muted },
  total: { fontSize: 20, fontFamily: font.bold, color: color.text },
  submit: { flex: 1 },
})
