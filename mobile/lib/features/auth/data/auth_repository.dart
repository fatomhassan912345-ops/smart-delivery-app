import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:smart_delivery/core/network/api_client.dart';
import 'package:smart_delivery/core/network/api_exception.dart';
import 'package:smart_delivery/core/storage/token_storage.dart';
import 'package:smart_delivery/features/auth/domain/app_user.dart';

class AuthRepository {
  AuthRepository(this._api, this._storage);

  final ApiClient _api;
  final TokenStorage _storage;

  Future<AppUser> login({required String email, required String password}) async {
    try {
      final res = await _api.dio.post<Map<String, dynamic>>(
        '/auth/login',
        data: {'email': email, 'password': password},
      );
      return await _saveSession(res.data!);
    } catch (e) {
      throw ApiException.from(e);
    }
  }

  Future<AppUser> register({
    required String fullName,
    required String email,
    required String phone,
    required String password,
    required UserRole role,
    String? referralCode,
  }) async {
    try {
      final res = await _api.dio.post<Map<String, dynamic>>(
        '/auth/register',
        data: {
          'fullName': fullName,
          'email': email,
          'phone': phone,
          'password': password,
          'role': role.apiValue,
          if (referralCode != null && referralCode.isNotEmpty) 'referralCode': referralCode,
        },
      );
      return await _saveSession(res.data!);
    } catch (e) {
      throw ApiException.from(e);
    }
  }

  Future<AppUser> me() async {
    try {
      final res = await _api.dio.get<Map<String, dynamic>>('/users/me');
      return AppUser.fromJson(res.data!['data'] as Map<String, dynamic>);
    } catch (e) {
      throw ApiException.from(e);
    }
  }

  Future<void> logout() => _storage.clear();

  Future<AppUser> _saveSession(Map<String, dynamic> body) async {
    final data = body['data'] as Map<String, dynamic>;
    await _storage.saveTokens(
      access: data['accessToken'] as String,
      refresh: data['refreshToken'] as String,
    );
    return AppUser.fromJson(data['user'] as Map<String, dynamic>);
  }
}

final authRepositoryProvider = Provider<AuthRepository>(
  (ref) => AuthRepository(ref.watch(apiClientProvider), ref.watch(tokenStorageProvider)),
);