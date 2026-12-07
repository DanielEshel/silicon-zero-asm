import json

q = {
    "id": "enarsi-loop-x05",
    "options": [
      {"id": "a", "text": "Both ABR1 and ABR2 independently translate every Type-7 LSA into Type-5 LSAs, and Area 0 relies on BGP."},
      {"id": "b", "text": "Only the single elected NSSA translator router translates Type-7 LSAs with P-bit active."},
      {"id": "c", "text": "ABR1 clears the Propagate bit on Type-5 LSAs before flooding them back into the NSSA to prevent loops."},
      {"id": "d", "text": "OSPF protocol specifications strictly prohibit more than one Area Border Router from attaching to NSSA."}
    ],
    "correctOptionIds": ["b"]
}

correct_lens = [len(opt['text']) for opt in q['options'] if opt['id'] in q['correctOptionIds']]
wrong_lens = [len(opt['text']) for opt in q['options'] if opt['id'] not in q['correctOptionIds']]
max_correct = max(correct_lens)
max_wrong = max(wrong_lens)
min_len = min(len(opt['text']) for opt in q['options'])
max_len = max(len(opt['text']) for opt in q['options'])

print(f"Max correct length: {max_correct}")
print(f"Max wrong length: {max_wrong}")
print(f"Min overall length: {min_len}, Max overall length: {max_len}")
print(f"Spread: {(max_len - min_len) / min_len * 100:.1f}%")
print(f"Has wrong > max_correct? {max_wrong > max_correct}")

for opt in q['options']:
    print(f"  [{opt['id']}] ({len(opt['text'])}) {opt['text']}")
