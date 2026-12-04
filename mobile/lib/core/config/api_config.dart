class ApiConfig {
  ApiConfig._();

  // 192.168.1.2 is the laptop's Wi-Fi IP, used when running on a real phone.
  // (Use 10.0.2.2 instead when running on the Android emulator.)
  static const String baseUrl = String.fromEnvironment(
    'API_URL',
    defaultValue: 'http://192.168.1.2:3000/api/v1',
  );
}