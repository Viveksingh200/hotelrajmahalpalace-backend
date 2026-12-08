export class AuthController {
  constructor(authService) {
    this.authService = authService;
  }

  login = async (req, res) => {
    const result = await this.authService.login(req.body);
    res.status(200).json({ success: true, data: result });
  };

  me = async (req, res) => {
    const user = await this.authService.getCurrentUser(req.user.sub);
    res.status(200).json({ success: true, data: user });
  };

  register = async (req, res) => {
    const created = await this.authService.register(req.body);
    res.status(201).json({ success: true, data: created });
  };

  forgotPassword = async (req, res) => {
    const result = await this.authService.requestPasswordReset(req.body);
    res.status(200).json({ success: true, data: result });
  };
}
