import { Feather } from '@expo/vector-icons';
import React, { useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from "react-native";
import Toast from 'react-native-toast-message';

interface PaymentData {
  cardNumber: string;
  cardHolderName: string;
  expiryDate: string;
  cvv: string;
  paymentMethod: 'card' | 'bank';
}

interface FeePaymentProps {
  onPaymentSuccess: (transactionId: string, amount: number) => void;
  isPaymentComplete: boolean;
  enrollmentData?: {
    fullName: string;
    route: string;
  };
}

export default function FeePayment({ onPaymentSuccess, isPaymentComplete, enrollmentData }: FeePaymentProps) {
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'bank'>('card');
  const [paymentData, setPaymentData] = useState<PaymentData>({
    cardNumber: '',
    cardHolderName: '',
    expiryDate: '',
    cvv: '',
    paymentMethod: 'card'
  });

  const feeAmount = 5000;

  const handleInputChange = (field: keyof PaymentData, value: string) => {
    setPaymentData(prev => ({ ...prev, [field]: value }));
  };

  const validatePayment = () => {
    if (paymentMethod === 'card') {
      if (!paymentData.cardNumber || paymentData.cardNumber.replace(/\s/g, '').length !== 16) { Toast.show({ type:'error', text1:'Invalid card number' }); return false; }
      if (!paymentData.cardHolderName.trim()) { Toast.show({ type:'error', text1:'Enter cardholder name' }); return false; }
      if (!paymentData.expiryDate || paymentData.expiryDate.length !== 5) { Toast.show({ type:'error', text1:'Enter valid expiry (MM/YY)' }); return false; }
      if (!paymentData.cvv || paymentData.cvv.length !== 3) { Toast.show({ type:'error', text1:'Enter CVV' }); return false; }
    }
    return true;
  };

  const handlePayment = async () => {
    if (!validatePayment()) return;
    setIsProcessing(true);
    await new Promise(res => setTimeout(res, 3000));
    const transactionId = `TXN${Date.now()}`;
    Toast.show({ type:'success', text1:'Payment successful!' });
    onPaymentSuccess(transactionId, feeAmount);
    setIsProcessing(false);
  };

  if (isPaymentComplete) {
    return (
      <View style={styles.center}>
        <Feather name="check-circle" size={80} color="green" />
        <Text style={styles.successText}>Payment Successful</Text>
        <Text>Amount Paid: PKR {feeAmount}</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {enrollmentData && (
        <View style={styles.infoBox}>
          <Text style={styles.infoLabel}>Student Name</Text>
          <Text style={styles.infoValue}>{enrollmentData.fullName}</Text>
          <Text style={styles.infoLabel}>Route</Text>
          <Text style={styles.infoValue}>{enrollmentData.route}</Text>
        </View>
      )}

      {/* Payment Method Selection */}
      <View style={{ flexDirection: 'row', marginBottom: 16 }}>
        <TouchableOpacity
          style={[styles.methodBtn, paymentMethod === 'card' && styles.methodBtnActive]}
          onPress={() => setPaymentMethod('card')}
        >
          <Feather name="credit-card" size={20} color={paymentMethod === 'card' ? '#1D4ED8' : '#888'} />
          <Text style={[styles.methodText, paymentMethod === 'card' && { color: '#1D4ED8' }]}>Card</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.methodBtn, paymentMethod === 'bank' && styles.methodBtnActive]}
          onPress={() => setPaymentMethod('bank')}
        >
          <Feather name="home" size={20} color={paymentMethod === 'bank' ? '#1D4ED8' : '#888'} />
          <Text style={[styles.methodText, paymentMethod === 'bank' && { color: '#1D4ED8' }]}>Bank</Text>
        </TouchableOpacity>
      </View>

      {paymentMethod === 'card' ? (
        <>
          {/* Card Number */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Card Number *</Text>
            <View style={styles.inputWrapper}>
              <Feather name="credit-card" size={20} color="#888" style={styles.icon} />
              <TextInput
                style={styles.input}
                placeholder="1234 5678 9012 3456"
                value={paymentData.cardNumber}
                onChangeText={text => handleInputChange('cardNumber', text)}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Cardholder Name */}
          <View style={styles.inputContainer}>
            <Text style={styles.label}>Cardholder Name *</Text>
            <TextInput
              style={styles.input}
              placeholder="Name on card"
              value={paymentData.cardHolderName}
              onChangeText={text => handleInputChange('cardHolderName', text)}
            />
          </View>

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            {/* Expiry */}
            <View style={{ flex: 1, marginRight: 8 }}>
              <Text style={styles.label}>Expiry *</Text>
              <TextInput
                style={styles.input}
                placeholder="MM/YY"
                value={paymentData.expiryDate}
                onChangeText={text => handleInputChange('expiryDate', text)}
              />
            </View>

            {/* CVV */}
            <View style={{ flex: 1 }}>
              <Text style={styles.label}>CVV *</Text>
              <TextInput
                style={styles.input}
                placeholder="123"
                value={paymentData.cvv}
                onChangeText={text => handleInputChange('cvv', text)}
              />
            </View>
          </View>
        </>
      ) : (
        <View style={styles.bankBox}>
          <Text>Bank Transfer Instructions:</Text>
          <Text>Bank: National Bank of Pakistan</Text>
          <Text>Account Title: AI-based Campus Transit</Text>
          <Text>Account Number: 1234567890123456</Text>
          <Text>IBAN: PK12NBPA1234567890123456</Text>
          <Text>After transfer, contact admin with transaction receipt.</Text>
        </View>
      )}

      <TouchableOpacity
        style={styles.button}
        onPress={handlePayment}
        disabled={isProcessing || paymentMethod === 'bank'}
      >
        {isProcessing ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>{paymentMethod === 'bank' ? 'Contact Admin After Transfer' : `Pay PKR ${feeAmount}`}</Text>}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, paddingBottom: 40 },
  inputContainer: { marginBottom: 16 },
  label: { marginBottom: 4, fontWeight: '600' },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: '#ccc', borderRadius: 8 },
  icon: { marginHorizontal: 8 },
  input: { flex: 1, paddingVertical: 8, paddingHorizontal: 8, borderWidth: 1, borderColor: '#ccc', borderRadius: 8 },
  methodBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, padding: 12, borderWidth: 1, borderColor: '#ccc', borderRadius: 8, marginRight: 8 },
  methodBtnActive: { borderColor: '#1D4ED8', backgroundColor: '#DBEAFE' },
  methodText: { marginLeft: 4 },
  button: { backgroundColor: '#16A34A', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontWeight: '600' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  successText: { fontSize: 18, fontWeight: '700', color: 'green', marginVertical: 8 },
  infoBox: { backgroundColor: '#DBEAFE', padding: 16, borderRadius: 8, marginBottom: 16 },
  infoLabel: { fontSize: 12, color: '#555' },
  infoValue: { fontSize: 16, fontWeight: '600', marginBottom: 8 },
  bankBox: { backgroundColor: '#FEF3C7', padding: 16, borderRadius: 8 }
});
