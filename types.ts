
export interface SubTask {
  id: string;
  name: string;
  completed: boolean;
}

export interface Task {
  id: string;
  name: string;
  dopamineCharge: number;
  completed: boolean;
  tags: string[];
  subtasks: SubTask[];
}
