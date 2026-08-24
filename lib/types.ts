export type ContestStatus = "招募中" | "报名截止" | "进行中" | "已结束";

export interface Contest {
  id: string;
  name: string;
  organizer: string;
  sourceUrl: string;
  sourceSite: string;
  registerDeadline: string;
  eventStart: string;
  eventEnd: string;
  province: string;
  city: string;
  venue: string;
  online: boolean;
  category: string;
  tags: string[];
  isVibeCoding: boolean;
  level: string;
  requirements: string;
  awards: string;
  description: string;
  cover: string;
  status: ContestStatus;
  createdAt: string;
  updatedAt: string;
}
