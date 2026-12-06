import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'event.dart';

const serviceNames = ['Videography','Photography','Editing','Documentation','Poster Design'];
const eventStatuses = ['upcoming','captured','editing','delivered'];

class EventForm extends StatefulWidget {
  const EventForm({super.key, this.initialStatus = 'upcoming'});
  final String initialStatus;
  @override State<EventForm> createState()=>_EventFormState();
}
class _EventFormState extends State<EventForm> {
  final _form = GlobalKey<FormState>(); final _name=TextEditingController(), _link=TextEditingController(), _notes=TextEditingController(); DateTime _date=DateTime.now(); String _status='upcoming'; final Set<String> _services={}; final Set<String> _crew={};
  @override void initState(){super.initState();_status=widget.initialStatus;}
  Future<void> _save() async { if(!_form.currentState!.validate()) return; await FirebaseFirestore.instance.collection('events').add(ClubEvent(id:'',name:_name.text.trim(),date:_date,status:_status,services:_services.toList(),crewIds:_crew.toList(),deliveryLink:_link.text.trim(),notes:_notes.text.trim()).toMap(FirebaseAuth.instance.currentUser!.uid)); if(mounted) Navigator.pop(context); }
  @override Widget build(BuildContext context)=>Scaffold(appBar:AppBar(title:const Text('Log New HELIOS Event')),body:SafeArea(child:Form(key:_form,child:ListView(padding:const EdgeInsets.all(18),children:[TextFormField(controller:_name,decoration:const InputDecoration(labelText:'Event Name *',hintText:'e.g. Cultural Fest Day 1'),validator:(v)=>v==null||v.trim().isEmpty?'Event name is required':null),const SizedBox(height:12),ListTile(contentPadding:EdgeInsets.zero,title:const Text('Event date'),subtitle:Text('${_date.day}/${_date.month}/${_date.year}'),trailing:const Icon(Icons.calendar_month),onTap:()async{final d=await showDatePicker(context:context,firstDate:DateTime(2010),lastDate:DateTime(2100),initialDate:_date);if(d!=null)setState(()=>_date=d);}),DropdownButtonFormField<String>(value:_status,decoration:const InputDecoration(labelText:'Status'),items:eventStatuses.map((s)=>DropdownMenuItem(value:s,child:Text(s.toUpperCase()))).toList(),onChanged:(v)=>setState(()=>_status=v!)),const SizedBox(height:18),const Text('Services / Work Covered',style:TextStyle(fontWeight:FontWeight.w600)),Wrap(spacing:8,children:serviceNames.map((s)=>FilterChip(label:Text(s),selected:_services.contains(s),onSelected:(v)=>setState(()=>v?_services.add(s):_services.remove(s)))).toList()),const SizedBox(height:12),const Text('Who all attended',style:TextStyle(fontWeight:FontWeight.w600)),StreamBuilder(stream:FirebaseFirestore.instance.collection('crew').orderBy('name').snapshots(),builder:(context,snap){if(!snap.hasData)return const LinearProgressIndicator();return Wrap(spacing:8,children:snap.data!.docs.map((d){final n=d.data()['name'] as String? ?? 'Crew';return FilterChip(label:Text(n),selected:_crew.contains(d.id),onSelected:(v)=>setState(()=>v?_crew.add(d.id):_crew.remove(d.id)));}).toList());}),const SizedBox(height:12),TextField(controller:_link,decoration:const InputDecoration(labelText:'Delivery Link',hintText:'Drive / Reel / Folder URL')),const SizedBox(height:12),TextField(controller:_notes,maxLines:4,decoration:const InputDecoration(labelText:'Notes / Deliverables Summary',hintText:'120 photos + 1 aftermovie delivered…')),const SizedBox(height:20),FilledButton(onPressed:_save,child:const Text('Create Event'))]))));
}
