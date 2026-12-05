// English content for M4 pages. HONEST STATUS: this text was drafted by the prototype team and has
// NOT been reviewed by a GBV practitioner, a clinician, a lawyer or a native speaker. Every page
// that uses it shows `reviewNotice`. It deliberately contains no phone numbers, no legal citations
// and no medical deadlines, because those need qualified review (SRS 10, 23.6, NFR-12).
import type { Category } from '../api/services'

export type HappeningGroup = {
  id: string
  title: string
  examples: string[]
  options: string
  categories: Category[]
  extra?: 'online' | 'child'
}

export const en = {
  reviewNotice:
    'Prototype text. A GBV practitioner, a clinician and a lawyer have not reviewed it yet, so please do not treat it as professional advice. It may change.',

  happening: {
    heading: "What's happening?",
    intro:
      'Pick the description that sounds closest. You do not need the right word, and you can open more than one. KELELA does not score your answers, label you, or remember which one you read.',
    noRecord: 'KELELA does not record which group you open.',
    findLabel: 'Find services:',
    guideLink: 'Ask the guide about this',
    onlineLink: 'Read more about online abuse',
    under18: {
      heading: 'If you are under 18',
      body:
        'You are allowed to ask for help and to ask questions. KELELA does not ask your age. A hospital One-Stop Centre or a child-protection service can explain what happens next. In this prototype, KELELA can show you these services but cannot send a request on your behalf.',
      reporting:
        'Some professionals may have duties to report when a child is at risk. KELELA does not explain those rules yet because they need legal review.',
      find: 'Find help for children and young people',
    },
    groups: [
      {
        id: 'physical',
        title: 'Someone is hurting my body',
        examples: ['Hitting, slapping, pushing or burning', 'Being hurt with an object', 'Being held or locked in'],
        options:
          'You can get medical care for injuries without telling anyone who caused them. Going to the police is one option, never something you must do to read information here.',
        categories: ['health_facility', 'osc', 'police_unit', 'counselling', 'legal_aid', 'shelter'],
      },
      {
        id: 'sexual',
        title: 'Someone forced or pressured me into sex or touching',
        examples: ['Sex or touching you did not agree to', 'Being pressured or threatened into sex', 'A partner or family member forcing sex'],
        options:
          'What happened is not your fault. Medical care is important for your health, and sooner is better. It is also still worth going later. A hospital One-Stop Centre may offer medical care, police and legal advice together where one exists, but not every area has one. You decide what to do.',
        categories: ['osc', 'health_facility', 'counselling', 'legal_aid', 'police_unit'],
      },
      {
        id: 'control',
        title: 'A partner or family member controls or threatens me',
        examples: [
          'Being watched, followed or checked on all the time',
          'Being threatened, insulted or humiliated',
          'Being kept from friends, family, work or school',
        ],
        options:
          'Control and threats are a form of violence even when nobody is hit. You can read, talk to a person, or look at services at your own pace.',
        categories: ['counselling', 'legal_aid', 'shelter', 'police_unit'],
      },
      {
        id: 'money',
        title: 'Someone controls my money or property',
        examples: ['Taking your wages or savings', 'Stopping you from working or owning things', 'Taking land, a home or belongings'],
        options: 'Legal advice services can explain your options. Asking for advice does not mean you have to start a case.',
        categories: ['legal_aid', 'counselling'],
      },
      {
        id: 'girl',
        title: 'A girl is being pushed into marriage or cutting',
        examples: ['A girl is being made to marry', 'A girl is being prepared for cutting (female genital cutting)'],
        options:
          'If this is about you or a girl you know, a child-protection service or a hospital One-Stop Centre can explain what help exists. You can ask without giving names.',
        categories: ['child_protection', 'health_facility', 'osc', 'legal_aid'],
        extra: 'child',
      },
      {
        id: 'online',
        title: 'Something is happening online or on my phone',
        examples: ['Threats to share private pictures', 'Fake accounts using your name or photo', 'Being tracked or watched through a phone or accounts'],
        options: 'KELELA has a page for this. It never asks for your pictures, chats or passwords.',
        categories: ['online_abuse', 'legal_aid', 'counselling'],
        extra: 'online',
      },
      {
        id: 'trafficking',
        title: 'Someone is making me work or travel against my will',
        examples: ['Being tricked about a job in another place or country', 'Having your documents taken', 'Being made to work without pay or choice'],
        options: 'There are services that help people who are being exploited. You can look at them without telling anyone.',
        categories: ['anti_trafficking', 'shelter', 'legal_aid'],
      },
      {
        id: 'unsure',
        title: 'I am not sure what is happening',
        examples: ['Something feels wrong but you do not have a word for it', 'You are worried about someone else'],
        options:
          'You do not need to know the right word. You can read, ask the guide, or look at services at your own pace. If you are worried about someone else, listening without pressure helps.',
        categories: ['counselling', 'legal_aid', 'osc'],
      },
    ] as HappeningGroup[],
  },

  onlineAbuse: {
    heading: 'Online abuse and blackmail',
    intro: 'Choose what is happening. Nothing you choose is saved.',
    legend: 'What is happening?',
    neverAsk: 'KELELA will never ask for your pictures, chats or passwords. Please do not type or upload them anywhere on this site.',
    legal:
      'The legal route for online abuse in Ethiopia is not clear to us. KELELA does not give legal advice. A lawyer or a legal aid service can explain your options.',
    noSpecialist:
      'No Ethiopian online-abuse specialist has been confirmed for this prototype. The directory entry for online abuse is a sample.',
    findLabel: 'Find online abuse help',
    topics: [
      {
        id: 'blackmail',
        title: 'Someone is threatening to share my private pictures or messages',
        steps: [
          'Do not pay and do not send more pictures, messages or money. Paying often leads to more demands.',
          'If it is safe, keep the threats: take screenshots on a device the person cannot see.',
          'Think before blocking. Blocking can alert the person, so choose a moment that feels safe.',
          'Report the account to the platform. Most platforms have a way to report threats and private images.',
          'Talk to someone you trust, or to a service that helps with online abuse.',
        ],
      },
      {
        id: 'leaked',
        title: 'My private pictures or messages were shared',
        steps: [
          'Sharing private pictures without permission is a wrong done to you. It is not your fault.',
          'If it is safe, keep a record: screenshots and the address of the page or account.',
          'Report the content to the platform and ask for it to be removed.',
          'Talk to someone you trust, or to a service that can support you.',
        ],
      },
      {
        id: 'stalking',
        title: 'Someone is following or tracking me online',
        steps: [
          'Notice patterns, such as someone knowing where you were or what you wrote. These are signs, not proof.',
          'If it is safe, keep a private record of what happens and when, somewhere the person cannot reach.',
          'Change passwords from a device the person cannot access. Changing settings can alert someone who is watching, so think about timing and safety.',
          'Talk to someone you trust, or to a service that helps with online abuse.',
        ],
      },
      {
        id: 'fake',
        title: 'Someone is pretending to be me',
        steps: [
          'Take screenshots of the fake account if it is safe to do so.',
          'Report the account to the platform as pretending to be you.',
          'If it is safe, tell people you know that the account is not yours, in your own words.',
          'Talk to someone you trust, or to a service that helps with online abuse.',
        ],
      },
      {
        id: 'device',
        title: 'I think someone is watching my phone or accounts',
        steps: [
          'Signs can include unknown apps, a battery that drains fast, or someone knowing things they should not. These are signs, not proof.',
          'Use a different device, one the person cannot reach, to look for help.',
          'Removing a monitoring app can alert the person. A trusted technician or a support service can check a device in a safer way.',
          'Use “Secure my accounts” below only when it is safe to make changes.',
        ],
      },
    ],
  },

  rights: {
    heading: 'Know your rights',
    body:
      'Plain-language legal cards are not published yet. They need a qualified lawyer to review them first, and KELELA will not show legal information that nobody has checked. This is planned, not available.',
    meanwhile: 'In the meantime a legal aid service can explain your options. Asking for advice does not mean starting a case.',
    find: 'Find legal advice services',
  },
}

export type Content = typeof en
