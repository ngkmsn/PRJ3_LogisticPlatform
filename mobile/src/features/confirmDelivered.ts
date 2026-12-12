import { Alert } from 'react-native'

/** Asks the driver to confirm before an order is marked delivered (cannot be undone). */
export function confirmDelivered(orderNumber: string | number, onConfirm: () => void) {
  Alert.alert('Xác nhận đã giao?', `Đơn #${orderNumber} sẽ được đánh dấu đã giao.`, [
    { text: 'Hủy', style: 'cancel' },
    { text: 'Đã giao', onPress: onConfirm },
  ])
}
