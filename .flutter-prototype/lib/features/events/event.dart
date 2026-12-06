import 'package:cloud_firestore/cloud_firestore.dart';

class ClubEvent {
  ClubEvent({required this.id, required this.name, required this.date, this.status = 'upcoming', this.services = const [], this.crewIds = const [], this.proofUrls = const [], this.deliveryLink = '', this.notes = ''});
  final String id, name, status, deliveryLink, notes;
  final DateTime date;
  final List<String> services, crewIds, proofUrls;
  factory ClubEvent.fromDoc(DocumentSnapshot<Map<String, dynamic>> doc) {
    final d = doc.data()!;
    return ClubEvent(id: doc.id, name: d['name'] ?? '', date: (d['date'] as Timestamp?)?.toDate() ?? DateTime.now(), status: d['status'] ?? 'upcoming', services: List<String>.from(d['services'] ?? []), crewIds: List<String>.from(d['crewIds'] ?? []), proofUrls: List<String>.from(d['proofUrls'] ?? []), deliveryLink: d['deliveryLink'] ?? '', notes: d['notes'] ?? '');
  }
  Map<String, dynamic> toMap(String uid) => {'name':name, 'date':Timestamp.fromDate(date), 'status':status, 'services':services, 'crewIds':crewIds, 'proofUrls':proofUrls, 'deliveryLink':deliveryLink, 'notes':notes, 'createdBy':uid, 'updatedAt':FieldValue.serverTimestamp(), 'createdAt':FieldValue.serverTimestamp()};
}
