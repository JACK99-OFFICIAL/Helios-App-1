import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../../core/theme.dart';

class AuthPage extends StatefulWidget {
  const AuthPage({super.key});
  @override
  State<AuthPage> createState() => _AuthPageState();
}

class _AuthPageState extends State<AuthPage> {
  final _email = TextEditingController();
  final _password = TextEditingController();
  final _name = TextEditingController();
  bool _register = false, _busy = false, _hide = true;

  Future<void> _submit() async {
    setState(() => _busy = true);
    try {
      if (_register) {
        final credential = await FirebaseAuth.instance.createUserWithEmailAndPassword(email: _email.text.trim(), password: _password.text);
        await credential.user?.updateDisplayName(_name.text.trim());
      } else {
        await FirebaseAuth.instance.signInWithEmailAndPassword(email: _email.text.trim(), password: _password.text);
      }
      if (mounted) context.go('/');
    } on FirebaseAuthException catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.message ?? 'Could not sign in')));
    } finally { if (mounted) setState(() => _busy = false); }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    body: Container(
      decoration: const BoxDecoration(gradient: LinearGradient(begin: Alignment.topLeft, end: Alignment.bottomRight, colors: [HeliosTheme.ink, Color(0xFF392313)])),
      child: SafeArea(child: Center(child: SingleChildScrollView(padding: const EdgeInsets.all(22), child: ConstrainedBox(constraints: const BoxConstraints(maxWidth: 480), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
        const Icon(Icons.wb_sunny_rounded, color: HeliosTheme.orange, size: 48),
        const SizedBox(height: 10),
        const Text('HELIOS', textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontWeight: FontWeight.w900, fontSize: 28, letterSpacing: 2)),
        const Text('STUDIO DB', textAlign: TextAlign.center, style: TextStyle(color: HeliosTheme.orange, fontSize: 12, fontWeight: FontWeight.bold, letterSpacing: 1.5)),
        const SizedBox(height: 28),
        const Text('Every event, crew member & photo proof in one place.', textAlign: TextAlign.center, style: TextStyle(color: Colors.white, fontSize: 26, fontWeight: FontWeight.bold)),
        const SizedBox(height: 10),
        const Text('Built for HELIOS Videography · Photography · Editing · Documentation · Poster Design teams', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
        const SizedBox(height: 26),
        Card(child: Padding(padding: const EdgeInsets.all(22), child: Column(crossAxisAlignment: CrossAxisAlignment.stretch, children: [
          SegmentedButton<bool>(segments: const [ButtonSegment(value: false, label: Text('Sign In')), ButtonSegment(value: true, label: Text('Register'))], selected: {_register}, onSelectionChanged: (v) => setState(() => _register = v.first)),
          const SizedBox(height: 20), Text(_register ? 'Create your account' : 'Welcome back', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 22)),
          if (_register) ...[const SizedBox(height: 14), TextField(controller: _name, decoration: const InputDecoration(labelText: 'Full name', prefixIcon: Icon(Icons.person_outline)))],
          const SizedBox(height: 14), TextField(controller: _email, keyboardType: TextInputType.emailAddress, decoration: const InputDecoration(labelText: 'Email ID', prefixIcon: Icon(Icons.mail_outline))),
          const SizedBox(height: 12), TextField(controller: _password, obscureText: _hide, decoration: InputDecoration(labelText: 'Password', prefixIcon: const Icon(Icons.lock_outline), suffixIcon: IconButton(onPressed: () => setState(() => _hide = !_hide), icon: Icon(_hide ? Icons.visibility : Icons.visibility_off)))),
          const SizedBox(height: 18), FilledButton(onPressed: _busy ? null : _submit, style: FilledButton.styleFrom(backgroundColor: HeliosTheme.orange, foregroundColor: HeliosTheme.ink, padding: const EdgeInsets.all(15)), child: Text(_busy ? 'Please wait…' : _register ? 'Create account' : 'Sign In')),
        ]))),
        const SizedBox(height: 14), const Text('Photo proofs · Crew tracking · Event delivery', textAlign: TextAlign.center, style: TextStyle(color: Colors.white70)),
      ]))))),
    ),
  );
}
