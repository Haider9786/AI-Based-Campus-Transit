import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Alert,
  Image as RNImage,
  Platform,
} from "react-native";
import { Picker } from "@react-native-picker/picker";
import Feather from "@expo/vector-icons/Feather";
import { Ionicons } from "@expo/vector-icons";
import Toast from "react-native-toast-message";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import * as FileSystem from "expo-file-system";
import { SERVER_BASE_URL } from "../services/api/networkConfig";
import { Colors, Spacing, BorderRadius, Typography, Shadows } from "./constants/design";
import { normalizeStopName } from "./constants/khewalStops";

interface EnrollmentData {
  fullName: string;
  fatherName: string;
  cnic: string;
  homeAddress: string;
  email: string;
  contactNumber: string;
  emergencyContact: string;
  route: string;
  stop: string;
}

interface PaymentData {
  method: 'easypaisa' | 'jazzcash';
  transferNumber: string;
  receiptImage: string | null;
}

export default function EnrollmentScreen() {
  const router = useRouter();

  // Define stops for each route (matching routes from livetracking.jsx)
  const routeStops: { [key: string]: string[] } = {
    "Pindi Road (GT Road / N-5)": ["Dhudial", "Mona stop", "Chaknurang stop", "Bhekhri stop", "Ashraf town", "Pindi phattak"],
    "Jehlum Road": ["Mulhal Mughlan", "Saigolabad", "Khewal (A)", "Khewal main stop", "Khewal (B)", "Chattal stop", "Dab stop", "Choa chowk stop", "Tatral stop"],
    "Talagang Road": ["Balkassar", "Thoha bhadhur stop", "Mureed stop", "Complex stop", "Odharwal stop", "15chowk stop"]
  };

  const [formData, setFormData] = useState<EnrollmentData>({
    fullName: "",
    fatherName: "",
    cnic: "",
    homeAddress: "",
    email: "",
    contactNumber: "",
    emergencyContact: "",
    route: "Pindi Road (GT Road / N-5)",
    stop: "",
  });

  const [paymentData, setPaymentData] = useState<PaymentData>({
    method: 'easypaisa',
    transferNumber: '',
    receiptImage: null
  });

  const [showPayment, setShowPayment] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = (field: keyof EnrollmentData, value: string) => {
    // Filter input based on field type
    let filteredValue = value;
    
    if (field === 'fullName' || field === 'fatherName') {
      // Only allow letters and spaces
      filteredValue = value.replace(/[^a-zA-Z\s]/g, '');
    } else if (field === 'contactNumber' || field === 'emergencyContact') {
      // Only allow digits
      filteredValue = value.replace(/[^0-9]/g, '');
    } else if (field === 'cnic') {
      // Allow digits and dashes
      filteredValue = value.replace(/[^0-9-]/g, '');
    }
    
    setFormData(prev => ({ ...prev, [field]: filteredValue }));
  };

  const handleRouteChange = (value: string) => {
    setFormData(prev => ({ ...prev, route: value, stop: "" }));
  };

  const validateForm = () => {
    console.log('Validating form data:', formData);

    if (!formData.fullName.trim()) return toast("Enter full name");
    if (!formData.fatherName.trim()) return toast("Enter father's name");

    // CNIC validation - accept format like 12345-1234567-1 or 1234512345671
    const cnicClean = formData.cnic.replace(/-/g, '');
    console.log('CNIC cleaned:', cnicClean, 'length:', cnicClean.length);
    if (cnicClean.length !== 13) {
      return toast(`Invalid CNIC: ${cnicClean.length} digits found, should be 13 digits. Format: 12345-1234567-1`);
    }

    if (!formData.homeAddress.trim()) return toast("Enter address");
    if (!formData.email.includes("@")) return toast("Invalid email");
    if (formData.contactNumber.length < 11) return toast("Invalid contact number");
    if (!formData.emergencyContact.trim()) return toast("Enter emergency contact");
    if (!formData.stop.trim()) return toast("Please select a stop");

    console.log('Form validation passed');
    return true;
  };

  const toast = (msg: string) => {
    Toast.show({ type: "error", text1: msg });
    return false;
  };

  const handleEnrollmentSubmit = async () => {
    console.log('handleEnrollmentSubmit called');
    
    if (!validateForm()) {
      console.log('Validation failed');
      return;
    }

    console.log('Starting enrollment submission...');
    setIsSubmitting(true);
    
    await new Promise(res => setTimeout(res, 2000));

    console.log('Setting showPayment to true');
    Toast.show({ type: "success", text1: "Enrollment submitted! Please complete payment." });
    setShowPayment(true);
    setIsSubmitting(false);
    
    console.log('Enrollment submission completed');
  };

  const handlePaymentSubmit = async () => {
    console.log('=== Submit Payment button pressed ===');
    console.log('Payment data:', { method: paymentData.method, transferNumber: paymentData.transferNumber, hasReceipt: !!paymentData.receiptImage });

    if (!paymentData.transferNumber.trim()) {
      Toast.show({ type: "error", text1: "Please enter transfer number" });
      return;
    }

    if (!paymentData.receiptImage) {
      Toast.show({ type: "error", text1: "Please upload payment receipt" });
      return;
    }

    setIsSubmitting(true);

    try {
      // Generate unique transaction ID
      const transactionId = `TXN${Date.now()}${Math.floor(Math.random() * 1000)}`;

      const API_URL = `${SERVER_BASE_URL}/api/payment-verification/submit`;

      console.log('Submitting payment to:', API_URL);
      console.log('Receipt image length:', paymentData.receiptImage?.length || 0);

      const response = await fetch(API_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          studentId: formData.email,
          amount: 2000,
          method: paymentData.method,
          transactionId,
          transferNumber: paymentData.transferNumber,
          receiptImage: paymentData.receiptImage,
          enrollmentData: {
            fullName: formData.fullName,
            email: formData.email,
            contactNumber: formData.contactNumber,
            rollNo: `STU${Date.now()}`,
            department: 'Computer Science',
            fatherName: formData.fatherName,
            cnic: formData.cnic,
            homeAddress: formData.homeAddress,
            emergencyContact: formData.emergencyContact,
            route: formData.route,
            stop: normalizeStopName(formData.stop)
          }
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Server error response:', response.status, errorText);
        throw new Error(`Server returned ${response.status}: ${errorText}`);
      }

      const result = await response.json();

      console.log('Payment submission response:', result);

      if (result.success) {
        Alert.alert(
          'Payment Submitted Successfully!',
          'Your payment has been submitted for verification. Please wait for admin approval.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Navigate to student dashboard
                router.replace('/StudentDashboard');
              }
            }
          ]
        );
        Toast.show({
          type: "success",
          text1: "Payment submitted for verification!",
          text2: "Please wait for admin approval."
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Payment submission failed",
          text2: result.message || result.error || "Please try again."
        });
      }
    } catch (error) {
      console.error('Payment submission error:', error);
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      if (errMsg.includes('abort') || errMsg.includes('timeout')) {
        Toast.show({
          type: "error",
          text1: "Request timed out",
          text2: "Server took too long to respond. Please try again."
        });
      } else if (errMsg.includes('Network request failed') || errMsg.includes('Failed to fetch')) {
        Toast.show({
          type: "error",
          text1: "Cannot connect to server",
          text2: "Make sure the backend is running and your phone is on the same network."
        });
      } else {
        Toast.show({
          type: "error",
          text1: "Submission failed",
          text2: errMsg
        });
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleImageUpload = async () => {
    console.log('Upload button pressed!');

    // Test if Alert is working
    Alert.alert(
      'Upload Receipt',
      'Choose a method to upload your payment receipt',
      [
        {
          text: 'Camera',
          onPress: async () => {
            console.log('Camera option selected');
            try {
              const { status } = await ImagePicker.requestCameraPermissionsAsync();
              console.log('Camera permission status:', status);

              if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Camera permission is required to upload receipt');
                return;
              }

              Toast.show({ type: "info", text1: "Opening camera..." });

              const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.3,
                base64: true,
              });

              console.log('Camera result:', result);

              if (!result.canceled && result.assets && result.assets[0]) {
                const asset = result.assets[0];

                // Try to get base64 first
                if (asset.base64) {
                  setPaymentData(prev => ({ ...prev, receiptImage: asset.base64 }));
                  Toast.show({ type: "success", text1: "Receipt captured successfully!" });
                } else if (asset.uri) {
                  // Fallback: read file as base64
                  try {
                    const base64 = await FileSystem.readAsStringAsync(asset.uri, {
                      encoding: FileSystem.EncodingType.Base64,
                    });
                    setPaymentData(prev => ({ ...prev, receiptImage: base64 }));
                    Toast.show({ type: "success", text1: "Receipt captured successfully!" });
                  } catch (fsError) {
                    console.error('File system error:', fsError);
                    Alert.alert('Error', 'Failed to process image. Please try again.');
                  }
                }
              } else {
                Toast.show({ type: "info", text1: "Camera cancelled" });
              }
            } catch (error) {
              console.error('Camera error:', error);
              Alert.alert('Error', 'Failed to capture receipt from camera');
            }
          },
        },
        {
          text: 'Gallery',
          onPress: async () => {
            console.log('Gallery option selected');
            try {
              const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
              console.log('Gallery permission status:', status);

              if (status !== 'granted') {
                Alert.alert('Permission Denied', 'Gallery permission is required to upload receipt');
                return;
              }

              Toast.show({ type: "info", text1: "Opening gallery..." });

              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                aspect: [4, 3],
                quality: 0.3,
                base64: true,
              });

              console.log('Gallery result:', result);

              if (!result.canceled && result.assets && result.assets[0]) {
                const asset = result.assets[0];

                // Try to get base64 first
                if (asset.base64) {
                  setPaymentData(prev => ({ ...prev, receiptImage: asset.base64 }));
                  Toast.show({ type: "success", text1: "Receipt selected successfully!" });
                } else if (asset.uri) {
                  // Fallback: read file as base64
                  try {
                    const base64 = await FileSystem.readAsStringAsync(asset.uri, {
                      encoding: FileSystem.EncodingType.Base64,
                    });
                    setPaymentData(prev => ({ ...prev, receiptImage: base64 }));
                    Toast.show({ type: "success", text1: "Receipt selected successfully!" });
                  } catch (fsError) {
                    console.error('File system error:', fsError);
                    Alert.alert('Error', 'Failed to process image. Please try again.');
                  }
                }
              } else {
                Toast.show({ type: "info", text1: "Gallery selection cancelled" });
              }
            } catch (error) {
              console.error('Gallery error:', error);
              Alert.alert('Error', 'Failed to select receipt from gallery');
            }
          },
        },
        {
          text: 'Cancel',
          style: 'cancel',
        },
      ]
    );
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      {!showPayment ? (
        <>
          {/* Enrollment Form */}
          <Text style={styles.sectionTitle}>Student Enrollment</Text>
          
          {/* Full Name */}
          <Input label="Full Name *" icon="user" value={formData.fullName}
            onChange={t => handleInputChange("fullName", t)} keyboardType="default" />

          <Input label="Father's Name *" icon="users" value={formData.fatherName}
            onChange={t => handleInputChange("fatherName", t)} keyboardType="default" />

          <Input label="CNIC *" icon="credit-card" value={formData.cnic}
            onChange={t => handleInputChange("cnic", t)} maxLength={15} placeholder="XXXXX-XXXXXXX-X" />

          <Input label="Home Address *" icon="map-pin" value={formData.homeAddress}
            onChange={t => handleInputChange("homeAddress", t)} multiline />

          <Input label="Email *" icon="mail" value={formData.email}
            onChange={t => handleInputChange("email", t)} keyboardType="email-address" />

          <Input label="Contact Number *" icon="phone" value={formData.contactNumber}
            onChange={t => handleInputChange("contactNumber", t)} keyboardType="phone-pad" maxLength={11} />

          <Input label="Emergency Contact *" icon="phone" value={formData.emergencyContact}
            onChange={t => handleInputChange("emergencyContact", t)} keyboardType="phone-pad" maxLength={11} />

          {/* Route */}
          <Text style={styles.label}>Select Route *</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={formData.route}
              onValueChange={handleRouteChange}
            >
              <Picker.Item label="Pindi Road (GT Road / N-5)" value="Pindi Road (GT Road / N-5)" />
              <Picker.Item label="Jehlum Road" value="Jehlum Road" />
              <Picker.Item label="Talagang Road" value="Talagang Road" />
            </Picker>
          </View>

          {/* Stop */}
          <Text style={styles.label}>Select Stop *</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={formData.stop}
              onValueChange={v => handleInputChange("stop", v)}
              enabled={routeStops[formData.route]?.length > 0}
            >
              <Picker.Item label="Select a stop" value="" />
              {routeStops[formData.route]?.map((stop) => (
                <Picker.Item key={stop} label={stop} value={stop} />
              ))}
            </Picker>
          </View>

          <TouchableOpacity 
            style={styles.button} 
            onPress={() => {
              console.log('Button pressed!');
              handleEnrollmentSubmit();
            }}
            disabled={isSubmitting}
          >
            {isSubmitting ? <ActivityIndicator color="#fff" /> :
              <Text style={styles.buttonText}>Submit Enrollment</Text>}
          </TouchableOpacity>
        </>
      ) : (
        <>
          {/* Payment Form */}
          <Text style={styles.sectionTitle}>Complete Payment</Text>
          <Text style={styles.sectionSubtitle}>Choose payment method and upload receipt</Text>

          {/* Payment Amount */}
          <View style={styles.paymentAmountCard}>
            <Text style={styles.paymentAmountLabel}>Total Amount</Text>
            <Text style={styles.paymentAmount}>Rs. 2,000</Text>
            <Text style={styles.paymentDescription}>Monthly bus pass fee</Text>
          </View>

          {/* Payment Method Selection */}
          <Text style={styles.label}>Payment Method *</Text>
          <View style={styles.pickerWrapper}>
            <Picker
              selectedValue={paymentData.method}
              onValueChange={v => setPaymentData(prev => ({ ...prev, method: v as 'easypaisa' | 'jazzcash' }))}
            >
              <Picker.Item label="Easypaisa" value="easypaisa" />
              <Picker.Item label="JazzCash" value="jazzcash" />
            </Picker>
          </View>

          {/* Payment Details */}
          <View style={styles.paymentDetailsCard}>
            <Text style={styles.paymentDetailsTitle}>Payment Details</Text>
            <View style={styles.paymentInfoRow}>
              <Text style={styles.paymentInfoLabel}>Account Number:</Text>
              <Text style={styles.paymentInfoValue}>
                {paymentData.method === 'easypaisa' ? '0345-1234567' : '0300-9876543'}
              </Text>
            </View>
            <View style={styles.paymentInfoRow}>
              <Text style={styles.paymentInfoLabel}>Account Name:</Text>
              <Text style={styles.paymentInfoValue}>AI Campus Transit</Text>
            </View>
            <View style={styles.paymentInfoRow}>
              <Text style={styles.paymentInfoLabel}>Reference:</Text>
              <Text style={styles.paymentInfoValue}>Bus Pass - {formData.fullName}</Text>
            </View>
          </View>

          {/* Transfer Number */}
          <Input 
            label={`Your ${paymentData.method === 'easypaisa' ? 'Easypaisa' : 'JazzCash'} Account Number *`} 
            icon="credit-card" 
            value={paymentData.transferNumber}
            onChange={t => setPaymentData(prev => ({ ...prev, transferNumber: t.replace(/[^0-9]/g, '') }))} 
            keyboardType="phone-pad"
            placeholder="Enter your account number"
            maxLength={11}
          />

          {/* Receipt Upload */}
          <Text style={styles.label}>Payment Receipt *</Text>
          <TouchableOpacity
            style={styles.uploadButton}
            onPress={handleImageUpload}
            activeOpacity={0.7}
          >
            <Ionicons name="camera" size={24} color="#666" />
            <Text style={styles.uploadButtonText}>
              {paymentData.receiptImage ? 'Change Receipt' : 'Upload Receipt'}
            </Text>
          </TouchableOpacity>

          {paymentData.receiptImage && (
            <View style={styles.receiptPreview}>
              <Text style={styles.receiptLabel}>Receipt Preview:</Text>
              <RNImage source={{ uri: `data:image/png;base64,${paymentData.receiptImage}` }} style={styles.receiptImage} />
            </View>
          )}

          <TouchableOpacity style={styles.button} onPress={handlePaymentSubmit}>
            {isSubmitting ? <ActivityIndicator color="#fff" /> :
              <Text style={styles.buttonText}>Submit Payment</Text>}
          </TouchableOpacity>
        </>
      )}
    </ScrollView>
  );
}

/* Reusable Input */
function Input({ label, icon, value, onChange, multiline=false, maxLength, placeholder, keyboardType }: any) {
  return (
    <View style={styles.inputContainer}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.inputWrapper}>
        <Feather name={icon} size={20} color="#888" />
        <TextInput
          style={styles.input}
          value={value}
          onChangeText={onChange}
          multiline={multiline}
          maxLength={maxLength}
          placeholder={placeholder}
          keyboardType={keyboardType || 'default'}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: Spacing.lg },
  inputContainer: { marginBottom: Spacing.lg },
  label: { fontWeight: Typography.semibold, marginBottom: Spacing.xs, color: Colors.text.primary },
  inputWrapper: { flexDirection: "row", alignItems: "center", borderWidth: 1, borderRadius: BorderRadius.md, padding: Spacing.sm, borderColor: Colors.slate[300], backgroundColor: Colors.surface },
  input: { flex: 1, marginLeft: Spacing.sm, color: Colors.text.primary },
  pickerWrapper: { borderWidth: 1, borderRadius: BorderRadius.md, marginBottom: Spacing.lg, borderColor: Colors.slate[300], backgroundColor: Colors.surface },
  button: { backgroundColor: Colors.primary[600], padding: Spacing.lg, borderRadius: BorderRadius.md, ...Shadows.md },
  buttonText: { color: Colors.text.inverse, textAlign: "center", fontWeight: Typography.semibold, fontSize: Typography.base },
  sectionTitle: { fontSize: Typography['2xl'], fontWeight: Typography.bold, marginBottom: Spacing.lg, color: Colors.text.primary },
  sectionSubtitle: { fontSize: Typography.sm, color: Colors.slate[500], marginBottom: Spacing['2xl'], textAlign: "center" },
  paymentAmountCard: { 
    backgroundColor: Colors.primary[600], 
    borderRadius: BorderRadius.xl, 
    padding: Spacing['2xl'], 
    marginBottom: Spacing['2xl'],
    alignItems: "center",
    ...Shadows.lg
  },
  paymentAmountLabel: { fontSize: Typography.sm, color: Colors.text.inverse, marginBottom: Spacing.xs },
  paymentAmount: { fontSize: Typography['4xl'], fontWeight: Typography.bold, color: Colors.text.inverse, marginBottom: Spacing.xs },
  paymentDescription: { fontSize: Typography.xs, color: Colors.primary[100] },
  paymentDetailsCard: { 
    backgroundColor: Colors.slate[50], 
    borderWidth: 1, 
    borderColor: Colors.slate[200], 
    borderRadius: BorderRadius.lg, 
    padding: Spacing.lg, 
    marginBottom: Spacing.lg,
    ...Shadows.sm
  },
  paymentDetailsTitle: { fontSize: Typography.lg, fontWeight: Typography.bold, color: Colors.text.primary, marginBottom: Spacing.md },
  paymentInfoRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: Spacing.sm },
  paymentInfoLabel: { fontSize: Typography.sm, color: Colors.slate[500], fontWeight: Typography.medium },
  paymentInfoValue: { fontSize: Typography.sm, color: Colors.text.primary, fontWeight: Typography.semibold },
  uploadButton: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "center", 
    backgroundColor: Colors.slate[100], 
    borderWidth: 1, 
    borderColor: Colors.slate[300], 
    borderRadius: BorderRadius.lg, 
    padding: Spacing.lg, 
    marginBottom: Spacing.lg 
  },
  uploadButtonText: { marginLeft: Spacing.sm, color: Colors.slate[700], fontWeight: Typography.medium },
  receiptPreview: { 
    backgroundColor: Colors.slate[50], 
    borderWidth: 1, 
    borderColor: Colors.slate[200], 
    borderRadius: BorderRadius.lg, 
    padding: Spacing.md, 
    marginBottom: Spacing.lg 
  },
  receiptLabel: { fontSize: Typography.sm, fontWeight: Typography.semibold, marginBottom: Spacing.sm, color: Colors.slate[700] },
  receiptImage: { width: "100%", height: 200, borderRadius: BorderRadius.md, backgroundColor: Colors.slate[100] }
});
