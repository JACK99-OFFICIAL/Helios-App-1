import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';

const crewRoles = ['Lead Videographer','Videographer','Photographer','Video Editor','Poster Designer','Documentation Lead','Club Member'];

class CrewPage extends StatelessWidget {
  const CrewPage({super.key});
  @override
  Widget build(BuildContext context) => Column(children: [
    Padding(padding: const EdgeInsets.all(12), child: Card(child: Padding(padding: const EdgeInsets.all(16), child: _AddCrewForm(key: UniqueKey())))),
    Expanded(child: StreamBuilder<QuerySnapshot<Map<String,dynamic>>>(stream: FirebaseFirestore.instance.collection('crew').orderBy('name').snapshots(), builder: (context, snap) {
      if (snap.hasError) return const Center(child: Text('Could not load crew. Check your connection.'));
      if (!snap.hasData) return const Center(child: CircularProgressIndicator());
      if (snap.data!.docs.isEmpty) return const Center(child: Text('No crew members yet. Add your first member above.'));
      return ListView.builder(padding: const EdgeInsets.all(12), itemCount: snap.data!.docs.length, itemBuilder: (context, i) {
        final doc = snap.data!.docs[i], data = doc.data(); final name = data['name'] ?? 'Crew member';
        return Card(child: ListTile(leading: CircleAvatar(child: Text(name.substring(0,1).toUpperCase())), title: Text(name), subtitle: Text('${data['role'] ?? 'Club Member'}  ·  ${data['yearDeptPhone'] ?? ''}'), trailing: IconButton(icon: const Icon(Icons.delete_outline), onPressed: () async { final ok = await showDialog<bool>(context: context, builder: (c) => AlertDialog(title: const Text('Delete crew member?'), content: Text('Remove $name from the crew list?'), actions: [TextButton(onPressed:()=>Navigator.pop(c,false), child: const Text('Cancel')), FilledButton(onPressed:()=>Navigator.pop(c,true), child: const Text('Delete'))])); if (ok == true) await doc.reference.delete(); })));
      });
    }))
  ]);
}

class _AddCrewForm extends StatefulWidget { const _AddCrewForm({super.key}); @override State<_AddCrewForm> createState()=>_AddCrewFormState(); }
class _AddCrewFormState extends State<_AddCrewForm> {
  final name = TextEditingController(), detail = TextEditingController(); String role = crewRoles.first;
  @override Widget build(BuildContext context) => Column(crossAxisAlignment: CrossAxisAlignment.start, children: [const Text('Add HELIOS Crew Member', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)), const SizedBox(height:12), TextField(controller:name, decoration:const InputDecoration(labelText:'Full name')), const SizedBox(height:8), DropdownButtonFormField<String>(value:role, items:crewRoles.map((r)=>DropdownMenuItem(value:r,child:Text(r))).toList(), onChanged:(v)=>setState(()=>role=v!), decoration:const InputDecoration(labelText:'Role')), const SizedBox(height:8), TextField(controller:detail, decoration:const InputDecoration(labelText:'Year / Dept / Phone')), const SizedBox(height:10), Align(alignment:Alignment.centerRight, child:FilledButton(onPressed:() async { if(name.text.trim().isEmpty)return; await FirebaseFirestore.instance.collection('crew').add({'name':name.text.trim(),'role':role,'yearDeptPhone':detail.text.trim(),'createdBy':FirebaseAuth.instance.currentUser?.uid,'createdAt':FieldValue.serverTimestamp()}); name.clear(); detail.clear(); if(mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content:Text('Crew member added'))); }, child:const Text('Add')))]);
}
