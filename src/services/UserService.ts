import { User } from '../entities/User';
import { UserRepository } from '../repositories/UserRepository';

export class UserService {
  async list(): Promise<User[]> {
    return UserRepository.findAll({ order: [['createdAt', 'DESC']] });
  }
}
