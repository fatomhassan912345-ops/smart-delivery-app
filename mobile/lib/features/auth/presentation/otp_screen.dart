import 'dart:async';
import 'dart:math' as math;
import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:smart_delivery/core/network/api_exception.dart';
import 'package:smart_delivery/core/theme/app_colors.dart';
import 'package:smart_delivery/core/theme/app_gradients.dart';
import 'package:smart_delivery/core/theme/app_text.dart';
import 'package:smart_delivery/core/widgets/app_image.dart';
import 'package:smart_delivery/core/widgets/primary_button.dart';
import 'package:smart_delivery/core/widgets/wave_background.dart';
import 'package:smart_delivery/features/auth/domain/register_data.dart';
import 'package:smart_delivery/features/auth/presentation/auth_controller.dart';
import 'package:smart_delivery/core/widgets/photo_widgets.dart';

class OtpScreen extends ConsumerStatefulWidget {
  const OtpScreen({super.key, required this.data});

  final RegisterData data;

  @override
  ConsumerState<OtpScreen> createState() => _OtpScreenState();
}

class _OtpScreenState extends ConsumerState<OtpScreen> {
  static const _length = 4;
  // Demo code until the SMS/OTP backend is connected
  static const _demoCode = '1234';

  final _code = TextEditingController();
  final _focus = FocusNode();
  Timer? _timer;
  int _seconds = 59;
  bool _loading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _code.addListener(() => setState(() => _error = null));
    _focus.addListener(() => setState(() {}));
    _startTimer();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _focus.requestFocus();
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    _code.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _startTimer() {
    _timer?.cancel();
    _seconds = 59;
    _timer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (_seconds <= 0) {
        t.cancel();
        return;
      }
      setState(() => _seconds--);
    });
  }

  Future<void> _verify() async {
    if (_code.text.length < _length) {
      setState(() => _error = 'اكتب الكود كامل');
      return;
    }
    if (_code.text != _demoCode) {
      setState(() => _error = 'الكود غير صحيح، حاول تاني');
      return;
    }

    final d = widget.data;
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      await ref.read(authControllerProvider.notifier).register(
            fullName: d.fullName,
            email: d.email,
            phone: d.phone,
            password: d.password,
            role: d.role,
          );
    } on ApiException catch (e) {
      if (mounted) setState(() => _error = e.message);
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Widget _box(int i) {
    final text = _code.text;
    final hasChar = i < text.length;
    final active = _focus.hasFocus && i == math.min(text.length, _length - 1);

    return AnimatedContainer(
      duration: const Duration(milliseconds: 180),
      width: 64,
      height: 72,
      alignment: Alignment.center,
      margin: const EdgeInsets.symmetric(horizontal: 6),
      decoration: BoxDecoration(
        color: Colors.white,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(
          color: active ? AppColors.primary : const Color(0xFFE8D9C8),
          width: active ? 2 : 1.2,
        ),
        boxShadow: [
          BoxShadow(
            color: AppColors.primary.withAlpha(active ? 70 : 20),
            blurRadius: active ? 16 : 10,
            offset: const Offset(0, 6),
          ),
        ],
      ),
      child: Text(hasChar ? text[i] : '', style: AppText.title(28)),
    );
  }

  @override
  Widget build(BuildContext context) {
    final canResend = _seconds <= 0;

    return Scaffold(
      body: CreamBackground(
        leaves: const [
          LeafSpec(0.84, 0.16, 54, 0.8),
          LeafSpec(0.05, 0.74, 50, -0.5),
        ],
        child: SafeArea(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(26, 4, 26, 64),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Align(
                  alignment: Alignment.centerLeft,
                  child: IconButton(
                    icon: const Icon(Icons.arrow_back_rounded, color: AppColors.text),
                    onPressed: () => context.pop(),
                  ),
                ),
                const SizedBox(height: 4),
                  const Center(
                  child: ImageFrame(
                    asset: AppAssets.envelope,
                    fallback: _EnvelopeFallback(),
                    size: 170,
                  ),
                ),
                const SizedBox(height: 14),
                Text('تحقق من رقم هاتفك', textAlign: TextAlign.center, style: AppText.title(26)),
                const SizedBox(height: 6),
                Text('أدخل الكود المرسل إليك على', textAlign: TextAlign.center, style: AppText.body(15, color: AppColors.text)),
                Directionality(
                  textDirection: TextDirection.ltr,
                  child: Text(
                    widget.data.phone,
                    textAlign: TextAlign.center,
                    style: AppText.title(17, color: AppColors.text),
                  ),
                ),
                const SizedBox(height: 26),
                Stack(
                  children: [
                    GestureDetector(
                      onTap: _focus.requestFocus,
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        textDirection: TextDirection.ltr,
                        children: List.generate(_length, _box),
                      ),
                    ),
                    Positioned.fill(
                      child: Opacity(
                        opacity: 0,
                        child: TextField(
                          controller: _code,
                          focusNode: _focus,
                          keyboardType: TextInputType.number,
                          maxLength: _length,
                          expands: true,
                          maxLines: null,
                          minLines: null,
                          inputFormatters: [FilteringTextInputFormatter.digitsOnly],
                          decoration: const InputDecoration(counterText: '', border: InputBorder.none),
                        ),
                      ),
                    ),
                  ],
                ),
                if (_error != null) ...[
                  const SizedBox(height: 12),
                  Text(
                    _error!,
                    textAlign: TextAlign.center,
                    style: AppText.body(14, color: AppColors.error, weight: FontWeight.w700),
                  ),
                ],
                if (kDebugMode) ...[
                  const SizedBox(height: 8),
                  Text(
                    'كود التجربة: $_demoCode',
                    textAlign: TextAlign.center,
                    style: AppText.body(12),
                  ),
                ],
                const SizedBox(height: 22),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    InkWell(
                      onTap: canResend ? () => setState(_startTimer) : null,
                      borderRadius: BorderRadius.circular(12),
                      child: Padding(
                        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 6),
                        child: Row(
                          children: [
                            Text(
                              canResend
                                  ? 'إعادة إرسال الكود'
                                  : 'إعادة إرسال الكود (00:${_seconds.toString().padLeft(2, '0')})',
                              style: AppText.body(
                                14,
                                color: canResend ? AppColors.primaryDark : AppColors.text,
                                weight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(width: 6),
                            Icon(
                              Icons.refresh_rounded,
                              size: 20,
                              color: canResend ? AppColors.primaryDark : AppColors.text,
                            ),
                          ],
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 20),
                PrimaryButton(label: 'تحقق', onPressed: _verify, loading: _loading),
                const SizedBox(height: 10),
                Center(
                  child: TextButton(
                    onPressed: () => context.pop(),
                    child: Text(
                      'تغيير رقم الهاتف',
                      style: AppText.body(15, color: AppColors.primaryDark, weight: FontWeight.w800),
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _EnvelopeFallback extends StatelessWidget {
  const _EnvelopeFallback();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 150,
      height: 150,
      decoration: const BoxDecoration(
        shape: BoxShape.circle,
        gradient: LinearGradient(
          begin: Alignment.topRight,
          end: Alignment.bottomLeft,
          colors: AppGradients.button,
        ),
      ),
      child: const Icon(Icons.mark_email_read_rounded, size: 78, color: Colors.white),
    );
  }
}