/* eslint-disable import/namespace */
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { Calendar, CheckCircle, Download, Hash, MapPin, Share2, User } from 'lucide-react-native';
import React, { useRef } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Toast from 'react-native-toast-message';

interface QRCodeDisplayProps {
  studentData: {
    fullName: string;
    email: string;
    route: string;
    cnic: string;
  };
  transactionId: string;
  amount: number;
  issueDate: string;
  expiryDate: string;
}

export default function QRCodeDisplay({
  studentData,
  transactionId,
  amount,
  issueDate,
  expiryDate,
}: QRCodeDisplayProps) {

  const qrRef = useRef<any>(null);

  const qrData = JSON.stringify({
    studentName: studentData.fullName,
    email: studentData.email,
    route: studentData.route,
    cnic: studentData.cnic,
    transactionId,
    amount,
    issueDate,
    expiryDate,
    status: 'ACTIVE'
  });

  // -------------------------
  // Download QR as PNG
  // -------------------------
  const handleDownload = () => {
    qrRef.current?.toDataURL(async (data: string) => {
      const filePath = FileSystem.documentDirectory + `bus-pass-${transactionId}.png`;

      await FileSystem.writeAsStringAsync(filePath, data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      const { status } = await MediaLibrary.requestPermissionsAsync();
      if (status !== 'granted') {
        Toast.show({ type: 'error', text1: 'Permission denied' });
        return;
      }

      await MediaLibrary.saveToLibraryAsync(filePath);
      Toast.show({ type: 'success', text1: 'QR Code saved to gallery!' });
    });
  };

  // -------------------------
  // Share QR
  // -------------------------
  const handleShare = () => {
    qrRef.current?.toDataURL(async (data: string) => {
      const filePath = FileSystem.documentDirectory + `bus-pass-${transactionId}.png`;

      await FileSystem.writeAsStringAsync(filePath, data, {
        encoding: FileSystem.EncodingType.Base64,
      });

      await Sharing.shareAsync(filePath);
    });
  };

  return (
    <View className="p-4 pb-24">

      {/* Status Card */}
      <View className="p-6 mb-4 bg-white rounded-2xl shadow">
        <View className="items-center mb-6">
          <View className="w-16 h-16 bg-green-100 rounded-full items-center justify-center mb-3">
            <CheckCircle size={38} color="green" />
          </View>
          <Text className="text-green-600 text-lg">Bus Pass Active</Text>
          <Text className="text-slate-600 text-sm mt-1 text-center">
            Your digital bus pass is ready. Show this QR code to the driver.
          </Text>
        </View>

        {/* QR Code */}
        <View className="bg-white border border-slate-300 p-6 rounded-xl items-center">
          <QRCode
            value={qrData}
            size={200}
            getRef={(ref) => qrRef.current = ref}
          />
          <Text className="text-xs text-slate-500 mt-3">Scan to verify</Text>
        </View>

        {/* Student Details */}
        <View className="mt-6 space-y-3">

          <View className="flex-row items-start gap-3 p-3 bg-slate-100 rounded-lg">
            <User color="blue" size={20} />
            <View>
              <Text className="text-xs text-slate-500">Student Name</Text>
              <Text className="text-slate-900">{studentData.fullName}</Text>
            </View>
          </View>

          <View className="flex-row items-start gap-3 p-3 bg-slate-100 rounded-lg">
            <MapPin color="blue" size={20} />
            <View>
              <Text className="text-xs text-slate-500">Route</Text>
              <Text className="text-slate-900">{studentData.route}</Text>
            </View>
          </View>

          <View className="flex-row items-start gap-3 p-3 bg-slate-100 rounded-lg">
            <Hash color="blue" size={20} />
            <View>
              <Text className="text-xs text-slate-500">Transaction ID</Text>
              <Text className="text-slate-900">{transactionId}</Text>
            </View>
          </View>

          <View className="flex-row justify-between gap-3">
            <View className="flex-row gap-2 p-3 bg-slate-100 rounded-lg flex-1">
              <Calendar color="blue" size={20} />
              <View>
                <Text className="text-xs text-slate-500">Issue Date</Text>
                <Text>{issueDate}</Text>
              </View>
            </View>

            <View className="flex-row gap-2 p-3 bg-slate-100 rounded-lg flex-1">
              <Calendar color="green" size={20} />
              <View>
                <Text className="text-xs text-slate-500">Valid Until</Text>
                <Text>{expiryDate}</Text>
              </View>
            </View>
          </View>

        </View>

        {/* Buttons */}
        <View className="flex-row gap-3 mt-6">
          <TouchableOpacity
            onPress={handleDownload}
            className="flex-1 border p-3 rounded-lg items-center flex-row justify-center"
          >
            <Download size={18} className="mr-2" />
            <Text>Download</Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={handleShare}
            className="flex-1 border p-3 rounded-lg items-center flex-row justify-center"
          >
            <Share2 size={18} className="mr-2" />
            <Text>Share</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* How to Use */}
      <View className="p-4 bg-white rounded-xl shadow">
        <Text className="text-slate-900 mb-3 font-medium">How to Use Your Bus Pass</Text>
        <View className="space-y-2">
          {[
            "Show this QR code to the bus driver",
            "Driver will scan and verify your pass",
            "Keep your pass active by paying fees",
            "You can download the QR for offline use"
          ].map((item, index) => (
            <View key={index} className="flex-row gap-3">
              <View className="w-5 h-5 rounded-full bg-blue-200 items-center justify-center">
                <Text className="text-blue-600 text-xs">{index + 1}</Text>
              </View>
              <Text className="text-slate-700 flex-1">{item}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Warning */}
      <View className="p-4 bg-amber-50 border border-amber-200 rounded-xl mt-4 flex-row gap-3">
        <View className="w-8 h-8 rounded-full bg-amber-100 items-center justify-center">
          <Text className="text-amber-600 text-lg">⚠</Text>
        </View>
        <Text className="text-amber-800 flex-1">
          Do not share your QR code. Misuse may result in suspension.
        </Text>
      </View>

      <Toast />
    </View>
  );
}
