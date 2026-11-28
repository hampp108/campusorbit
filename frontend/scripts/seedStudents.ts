import { store } from '../server/store';

const students = [
  { name: 'Vanshika', usn: 'DEMO001' },
  { name: 'Pooja Chandrakar', usn: 'DEMO002' },
  { name: 'Seemakurthi Koushitha', usn: 'DEMO003' },
  { name: 'Syed Shaguftah Mahnoor', usn: 'DEMO004' },
  { name: 'Siddhika Karthik', usn: 'DEMO005' },
  { name: 'Ananya Sharma', usn: 'DEMO006' },
  { name: 'Aditya Rao', usn: 'DEMO007' },
  { name: 'Priya Nair', usn: 'DEMO008' },
  { name: 'Rahul Verma', usn: 'DEMO009' },
  { name: 'Sneha Reddy', usn: 'DEMO010' },
  { name: 'Arjun Kumar', usn: 'DEMO011' },
  { name: 'Meghana Shetty', usn: 'DEMO012' },
  { name: 'Karthik Patel', usn: 'DEMO013' },
  { name: 'Aishwarya Das', usn: 'DEMO014' },
  { name: 'Rohan Gupta', usn: 'DEMO015' },
  { name: 'Divya Menon', usn: 'DEMO016' },
  { name: 'Nikhil Joshi', usn: 'DEMO017' },
  { name: 'Pallavi Rao', usn: 'DEMO018' },
  { name: 'Sanjay Kumar', usn: 'DEMO019' },
  { name: 'Keerthana R', usn: 'DEMO020' },
  { name: 'Varun Hegde', usn: 'DEMO021' },
  { name: 'Shreya Iyer', usn: 'DEMO022' },
  { name: 'Abhishek Singh', usn: 'DEMO023' },
  { name: 'Nandini Gowda', usn: 'DEMO024' },
  { name: 'Vivek Anand', usn: 'DEMO025' },
  { name: 'Harini S', usn: 'DEMO026' },
  { name: 'Manoj Bhat', usn: 'DEMO027' },
  { name: 'Pavithra M', usn: 'DEMO028' },
  { name: 'Siddharth Jain', usn: 'DEMO029' },
  { name: 'Akshaya Rao', usn: 'DEMO030' },
  { name: 'Darshan K', usn: 'DEMO031' },
  { name: 'Tanvi Kulkarni', usn: 'DEMO032' },
  { name: 'Girish Naik', usn: 'DEMO033' },
  { name: 'Monisha B', usn: 'DEMO034' },
  { name: 'Pranav Shetty', usn: 'DEMO035' },
  { name: 'Sahana R', usn: 'DEMO036' },
  { name: 'Akash Yadav', usn: 'DEMO037' },
];

const department = 'Computer Science and Engineering';
const semester = '5';

let added = 0;
let skipped = 0;

for (const student of students) {
  if (store.findUserByIdentifier(student.usn)) {
    console.log(`Skipped: ${student.name} (already exists)`);
    skipped++;
    continue;
  }

  store.createUser({
    name: student.name,
    email: `${student.usn.toLowerCase()}@campusorbit.demo`,
    usn: student.usn,
    department,
    semester,
    password: 'campus123',
  });

  console.log(`Added: ${student.name}`);
  added++;
}

console.log('\n========== SEED SUMMARY ==========');
console.log(`New students added: ${added}`);
console.log(`Already existed: ${skipped}`);
console.log(`Total students in database: ${added + skipped + 3}`);
console.log('Demo password for new accounts: campus123');
console.log('==================================');