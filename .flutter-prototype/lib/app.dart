import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:csv/csv.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'package:share_plus/share_plus.dart';
import 'core/theme.dart';
import 'features/auth/auth_page.dart';
import 'features/crew/crew_page.dart';
import 'features/events/events_page.dart';
import 'features/events/event_form.dart';

final _router = GoRouter(
  initialLocation: '/',
  redirect: (context, state) {
    final signedIn = FirebaseAuth.instance.currentUser != null;
    if (!signedIn && state.matchedLocation != '/login') return '/login';
    if (signedIn && state.matchedLocation == '/login') return '/';
    return null;
  },
  routes: [GoRoute(path: '/', builder: (_, __) => const HomeShell()), GoRoute(path: '/login', builder: (_, __) => const AuthPage())],
);

class HeliosApp extends StatelessWidget {
  const HeliosApp({super.key});
  @override Widget build(BuildContext context) => MaterialApp.router(title: 'Helios Database', theme: HeliosTheme.light(), routerConfig: _router, debugShowCheckedModeBanner: false);
}

class HomeShell extends StatefulWidget { const HomeShell({super.key}); @override State<HomeShell> createState()=>_HomeShellState(); }
class _HomeShellState extends State<HomeShell> {
  int _tab=0;
  @override Widget build(BuildContext context) {
    final user=FirebaseAuth.instance.currentUser;
    return Scaffold(appBar:AppBar(title:Row(children:[Container(width:34,height:34,decoration:BoxDecoration(color:HeliosTheme.orange,borderRadius:BorderRadius.circular(10)),child:const Icon(Icons.wb_sunny,color:Colors.white)),const SizedBox(width:9),const Text('HELIOS',style:TextStyle(fontWeight:FontWeight.w900,letterSpacing:1)),const SizedBox(width:6),const Chip(label:Text('STUDIO DB',style:TextStyle(fontSize:9)),visualDensity:VisualDensity.compact)]),actions:[if(user!=null)Padding(padding:const EdgeInsets.only(right:8),child:Center(child:Text(user.displayName??user.email??'Member',style:const TextStyle(fontSize:12)))),PopupMenuButton<String>(onSelected:(v)async{if(v=='logout'){await FirebaseAuth.instance.signOut();if(context.mounted)context.go('/login');} if(v=='export'){final result=await FirebaseFirestore.instance.collection('events').orderBy('date',descending:true).get();await shareEventsCsv(result.docs);}},itemBuilder:(_)=>const[PopupMenuItem(value:'export',child:Text('Export CSV')),PopupMenuItem(value:'logout',child:Text('Sign Out'))])]),body:Column(children:[_stats(),Expanded(child:_tab==3?const CrewPage():EventsPage(view:_tab))]),floatingActionButton:_tab==3?null:FloatingActionButton.extended(onPressed:()=>Navigator.push(context,MaterialPageRoute(builder:(_)=>const EventForm())),icon:const Icon(Icons.add),label:const Text('New Event'),backgroundColor:HeliosTheme.orange),bottomNavigationBar:NavigationBar(selectedIndex:_tab,onDestinationSelected:(v)=>setState(()=>_tab=v),destinations:const[NavigationDestination(icon:Icon(Icons.table_chart_outlined),label:'Grid'),NavigationDestination(icon:Icon(Icons.view_kanban_outlined),label:'Board'),NavigationDestination(icon:Icon(Icons.photo_library_outlined),label:'Proof Gallery'),NavigationDestination(icon:Icon(Icons.groups_outlined),label:'Crew') ]));
  }
  Widget _stats()=>StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream:FirebaseFirestore.instance.collection('events').snapshots(),builder:(context,snap){final docs=snap.data?.docs??[];final delivered=docs.where((d)=>d.data()['status']=='delivered').length;final proofs=docs.fold<int>(0,(n,d)=>n+((d.data()['proofUrls'] as List?)?.length??0));return SizedBox(height:62,child:ListView(scrollDirection:Axis.horizontal,padding:const EdgeInsets.symmetric(horizontal:12,vertical:9),children:[_stat('Events',docs.length),_stat('Delivered',delivered),_stat('Proofs',proofs)]));});
  Widget _stat(String label,int count)=>Card(child:Padding(padding:const EdgeInsets.symmetric(horizontal:16,vertical:8),child:Row(children:[Text('$count',style:const TextStyle(fontWeight:FontWeight.bold)),const SizedBox(width:5),Text(label)])));
}

Future<void> shareEventsCsv(List<QueryDocumentSnapshot<Map<String,dynamic>>> docs) async {
  final rows=<List<dynamic>>[['Event Name','Event Date','Services','Crew IDs','Status','Proof URLs','Delivery Link','Notes']];
  for(final doc in docs){final d=doc.data();rows.add([d['name'],d['date'],(d['services'] as List? ?? []).join('; '),(d['crewIds'] as List? ?? []).join('; '),d['status'],(d['proofUrls'] as List? ?? []).join('; '),d['deliveryLink'],d['notes']]);}
  await Share.share(const ListToCsvConverter().convert(rows),subject:'Helios Database events CSV');
}
