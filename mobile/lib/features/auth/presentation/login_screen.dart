import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:smart_delivery/core/network/api_exception.dart';
import 'package:smart_delivery/core/theme/app_colors.dart';
import 'package:smart_delivery/core/theme/app_text.dart';
import 'package:smart_delivery/core/utils/validators.dart';
import 'package:smart_delivery/core/widgets/app_text_field.dart';
import 'package:smart_delivery/core/widgets/brand_mark.dart';
import 'package:smart_delivery/core/widgets/primary_button.dart';
import 'package:smart_delivery/core/widgets/social_buttons.dart';
import 'package:smart_delivery/core/widgets/wave_background.dart';
import 'package:smart_delivery/features/auth/presentation/auth_controller.dart';

class LoginScreen extends ConsumerStatefulWidget {
  const LoginScreen({super.key});

  @override
  ConsumerState<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends ConsumerState<LoginScreen> {
  final _formKey = GlobalKey<FormState>();
  final _email = TextEditingController();
  final _password = TextEditingController();
  bool _obscure = true;
  bool _remember = true;
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _email.dispose();
    _password.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await ref.read(authControllerProvider.notifier).login(
            email: _email.text.trim(),
            password: _password.text,
          );
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _soon(String what) {
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('$what هيتفعل قريباً')));
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: CreamBackground(
        leaves: const [
          LeafSpec(0.04, 0.2, 64, -0.7),
          LeafSpec(0.88, 0.42, 54, 0.8),
          LeafSpec(0.06, 0.8, 50, 0.5),
        ],
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(26, 14, 26, 64),
            child: Form(
              key: _formKey,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  const Center(child: BrandMark(scale: 0.85)),
                  const SizedBox(height: 14),
                  Text('مرحباً بك مجدداً 👋', textAlign: TextAlign.center, style: AppText.title(26)),
                  const SizedBox(height: 2),
                  Text('سعيدين بعودتك معنا', textAlign: TextAlign.center, style: AppText.body(15)),
                  const SizedBox(height: 24),
                  AppTextField(
                    controller: _email,
                    label: 'البريد الإلكتروني',
                    icon: Icons.mail_outline_rounded,
                    keyboardType: TextInputType.emailAddress,
                    textInputAction: TextInputAction.next,
                    validator: Validators.email,
                  ),
                  const SizedBox(height: 12),
                  AppTextField(
                    controller: _password,
                    label: 'كلمة المرور',
                    icon: Icons.lock_outline_rounded,
                    obscure: _obscure,
                    textInputAction: TextInputAction.done,
                    validator: Validators.required,
                    suffix: IconButton(
                      icon: Icon(
                        _obscure ? Icons.visibility_off_outlined : Icons.visibility_outlined,
                        color: AppColors.textMuted,
                      ),
                      onPressed: () => setState(() => _obscure = !_obscure),
                    ),
                  ),
                  const SizedBox(height: 6),
                  Row(
                    children: [
                      InkWell(
                        onTap: () => setState(() => _remember = !_remember),
                        borderRadius: BorderRadius.circular(8),
                        child: Row(
                          children: [
                            Checkbox(
                              value: _remember,
                              onChanged: (v) => setState(() => _remember = v ?? true),
                              activeColor: AppColors.primary,
                              shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(6)),
                              side: const BorderSide(color: AppColors.primary, width: 1.6),
                            ),
                            Text('تذكرني', style: AppText.body(14, color: AppColors.text, weight: FontWeight.w600)),
                          ],
                        ),
                      ),
                      const Spacer(),
                      TextButton(
                        onPressed: () => _soon('استعادة كلمة المرور'),
                        child: Text(
                          'نسيت كلمة المرور؟',
                          style: AppText.body(14, color: AppColors.primaryDark, weight: FontWeight.w800),
                        ),
                      ),
                    ],
                  ),
                  if (_error != null) ...[
                    Container(
                      padding: const EdgeInsets.all(12),
                      decoration: BoxDecoration(
                        color: AppColors.error.withAlpha(25),
                        borderRadius: BorderRadius.circular(16),
                      ),
                      child: Text(_error!, style: const TextStyle(color: AppColors.error)),
                    ),
                    const SizedBox(height: 10),
                  ],
                  const SizedBox(height: 6),
                  PrimaryButton(
                    label: 'تسجيل الدخول',
                    icon: Icons.arrow_forward_rounded,
                    onPressed: _submit,
                    loading: _loading,
                  ),
                  const SizedBox(height: 20),
                  Row(
                    children: [
                      const Expanded(child: Divider(color: Color(0xFFE8D9C8))),
                      Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 14),
                        child: Text('أو', style: AppText.body(14, weight: FontWeight.w700)),
                      ),
                      const Expanded(child: Divider(color: Color(0xFFE8D9C8))),
                    ],
                  ),
                  const SizedBox(height: 18),
                  SocialButtons(onTap: (provider) => _soon('تسجيل الدخول بـ$provider')),
                  const SizedBox(height: 24),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text('ليس لديك حساب؟', style: AppText.body(14, color: AppColors.text)),
                      TextButton(
                        onPressed: () => context.go('/register'),
                        child: Text(
                          'إنشاء حساب جديد',
                          style: AppText.body(14, color: AppColors.primaryDark, weight: FontWeight.w900),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}